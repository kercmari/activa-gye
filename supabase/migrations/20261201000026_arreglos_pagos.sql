-- Migración 26 (ronda 15, XC1): arreglos de Pagos.
-- Fuente: docs/superpowers/plans/2026-12-01-ronda15-arreglos-pagos.md (sección «Qué se arregla») y
-- docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md (manda).
-- Las migraciones anteriores no se tocan: aquí se redefinen funciones copiando su última versión (la 25)
-- y cambiando solo lo pedido. La forma de salida no cambia.

-- ============ 2. Nutricionistas con cupo: el propio paciente no cuenta ============
-- Igual que choose_patient_plan: la aceptada del propio paciente no ocupa cupo para él,
-- así que su nutricionista actual aparece en la lista si la ocupa.
create or replace function public.list_available_nutritionists() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'SIN_SESION' using errcode = '42501'; end if;
  if not public.phase_on(2) then raise exception 'FASE_NO_ACTIVA' using errcode = 'P0001'; end if;
  return (
    with libres as (
      select p.id, p.full_name, p.avatar_path,
             public.rating_summary('nutricionista', p.id::text) as rating,
             public.nutri_patient_quota(p.id)
               - (select count(*)::int from public.care_requests c
                   where c.nutritionist_id = p.id and c.status = 'aceptada'
                     and c.patient_id <> auth.uid()) as free_slots
        from public.profiles p
       where p.role = 'nutricionista'
    )
    select coalesce(json_agg(json_build_object(
             'id', l.id, 'full_name', l.full_name, 'avatar_url', l.avatar_path,
             'rating', l.rating, 'free_slots', l.free_slots)
           order by (l.rating->>'average')::numeric desc nulls last, l.full_name), '[]'::json)
      from libres l
     where l.free_slots > 0
  );
end $$;
revoke all on function public.list_available_nutritionists() from public, anon;
grant execute on function public.list_available_nutritionists() to authenticated;

-- ============ 1b. Al aprobar: si no se asigna, el dato queda null ============
-- Copia entera de la migración 25; único cambio: nutritionist_id = null en la rama sin cupo.
create or replace function public.mark_invoice_paid(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_inv public.invoices;
  v_new_n public.subscriptions;
  v_old_n public.subscriptions;
  v_new_p public.patient_subscriptions;
  v_old_p public.patient_subscriptions;
  v_base timestamptz;
  v_saldo int;
  v_quota int;
  v_nutri uuid;
begin
  if auth.uid() is null then raise exception 'SIN_SESION' using errcode = '42501'; end if;
  select * into v_inv from public.invoices i where i.id = p_id for update;
  if not found then raise exception 'NO_EXISTE' using errcode = 'P0001'; end if;
  if not (public.is_admin() or (v_inv.payee_id is not null and v_inv.payee_id = auth.uid())) then
    raise exception 'NO_PERMITIDO' using errcode = '42501';
  end if;
  if v_inv.status not in ('pendiente', 'reportada') then
    raise exception 'ESTADO_INVALIDO' using errcode = 'P0001';
  end if;

  update public.invoices i set status = 'pagada', paid_at = now() where i.id = p_id;

  if v_inv.kind = 'suscripcion' and v_inv.subscription_id is not null then
    select * into v_new_n from public.subscriptions s where s.id = v_inv.subscription_id for update;
    v_base := now();
    select * into v_old_n from public.subscriptions s
     where s.nutritionist_id = v_new_n.nutritionist_id and s.status = 'activa' and s.id <> v_new_n.id
     for update;
    if found then
      if v_old_n.current_period_end > now() and v_old_n.plan_id = v_new_n.plan_id then
        v_base := v_old_n.current_period_end;   -- renovación: se suma al vencimiento actual
      end if;
      update public.subscriptions s set status = 'cancelada' where s.id = v_old_n.id;
    end if;
    update public.subscriptions s
       set status = 'activa', current_period_end = v_base + interval '30 days'
     where s.id = v_new_n.id;
  end if;

  if v_inv.kind = 'suscripcion_paciente' and v_inv.patient_subscription_id is not null then
    select * into v_new_p from public.patient_subscriptions s where s.id = v_inv.patient_subscription_id for update;
    v_base := now();
    v_saldo := 0;
    select * into v_old_p from public.patient_subscriptions s
     where s.patient_id = v_new_p.patient_id and s.status = 'activa' and s.id <> v_new_p.id
     for update;
    if found then
      if v_old_p.current_period_end > now() then
        v_saldo := v_old_p.recipes_left;        -- las recetas que quedan se conservan
        if v_old_p.plan_id = v_new_p.plan_id then
          v_base := v_old_p.current_period_end; -- renovación anticipada: se suma al vencimiento
        end if;
      end if;
      update public.patient_subscriptions s set status = 'cancelada' where s.id = v_old_p.id;
    end if;
    select coalesce(p.recipe_quota, 0) into v_quota from public.subscription_plans p where p.id = v_new_p.plan_id;
    update public.patient_subscriptions s
       set status = 'activa',
           current_period_end = v_base + interval '30 days',
           recipes_left = v_saldo + v_quota
     where s.id = v_new_p.id;

    -- Nutricionista elegido: se asigna directo si sigue siendo nutricionista y tiene cupo.
    -- El candado por nutricionista evita que dos aprobaciones superen el cupo.
    v_nutri := null;
    if v_new_p.nutritionist_id is not null then
      perform pg_advisory_xact_lock(hashtext(v_new_p.nutritionist_id::text));
      if exists (select 1 from public.profiles p
                  where p.id = v_new_p.nutritionist_id and p.role = 'nutricionista')
         and (select count(*)::int from public.care_requests c
               where c.nutritionist_id = v_new_p.nutritionist_id and c.status = 'aceptada'
                 and c.patient_id <> v_inv.payer_id)
             < public.nutri_patient_quota(v_new_p.nutritionist_id) then
        v_nutri := v_new_p.nutritionist_id;
      end if;
    end if;

    if v_nutri is not null then
      -- Una sola aceptada: la abierta se cancela y la de otro nutricionista se finaliza.
      update public.care_requests c set status = 'cancelada', closed_at = now()
       where c.patient_id = v_inv.payer_id and c.status = 'abierta';
      update public.care_requests c set status = 'finalizada', closed_at = now()
       where c.patient_id = v_inv.payer_id and c.status = 'aceptada'
         and c.nutritionist_id is distinct from v_nutri;
      if not exists (select 1 from public.care_requests c
                      where c.patient_id = v_inv.payer_id and c.status = 'aceptada'
                        and c.nutritionist_id = v_nutri) then
        insert into public.care_requests (patient_id, nutritionist_id, status, message, accepted_at)
        values (v_inv.payer_id, v_nutri, 'aceptada', 'Suscripción aprobada: nutricionista elegido', now());
      end if;
      perform public.notify(v_inv.payer_id, 'suscripcion_asignada', 'Tu nutricionista fue asignado',
                            'Tu suscripción está activa y ya tienes a tu nutricionista.',
                            '/mi-panel?tab=nutricionista');
      perform public.notify(v_nutri, 'suscripcion_asignada', 'Tienes un paciente nuevo',
                            'Una suscripción aprobada quedó asignada a tu lista de pacientes.',
                            '/nutri/pacientes');
    elsif not exists (select 1 from public.care_requests c
                       where c.patient_id = v_inv.payer_id and c.status in ('abierta', 'aceptada')) then
      -- Sin nutricionista elegido o sin cupo: solicitud abierta para que una nutricionista la tome.
      insert into public.care_requests (patient_id, status, message)
      values (v_inv.payer_id, 'abierta', 'Suscripción activa: continuar después de la semana gratis');
      -- El elegido ya no tiene cupo: el dato queda fiel (sin nutricionista asignado).
      update public.patient_subscriptions s set nutritionist_id = null where s.id = v_new_p.id;
    end if;
  end if;
end $$;
revoke all on function public.mark_invoice_paid(uuid) from public, anon;
grant execute on function public.mark_invoice_paid(uuid) to authenticated;

-- ============ 1a. Mi suscripción: el nutricionista sale de la asignación real ============
-- Activa: la aceptada más reciente del paciente (null si no tiene). Pendiente: el elegido.
-- Misma forma de salida que la migración 25.
create or replace function public.my_patient_subscription()
returns table (id uuid, plan_id uuid, plan_name text, monthly_price numeric,
               status text, current_period_end timestamptz, created_at timestamptz, recipes_left int,
               nutritionist_id uuid, nutritionist_name text)
language sql stable security definer set search_path = public as $$
  select s.id, s.plan_id, p.name, p.monthly_price,
         case when s.status = 'activa' and s.current_period_end <= now() then 'vencida'
              else s.status end as status,
         s.current_period_end, s.created_at, s.recipes_left,
         nid.nutritionist_id, n.full_name as nutritionist_name
    from public.patient_subscriptions s
    join public.subscription_plans p on p.id = s.plan_id
    left join lateral (
      select case when s.status = 'activa' then
               (select c.nutritionist_id from public.care_requests c
                 where c.patient_id = auth.uid() and c.status = 'aceptada'
                   and c.nutritionist_id is not null
                 order by c.accepted_at desc nulls last, c.created_at desc
                 limit 1)
             else s.nutritionist_id end as nutritionist_id
    ) nid on true
    left join public.profiles n on n.id = nid.nutritionist_id
   where s.patient_id = auth.uid() and s.status <> 'cancelada'
   order by (s.status = 'activa') desc, s.created_at desc
   limit 1
$$;
revoke all on function public.my_patient_subscription() from public, anon;
grant execute on function public.my_patient_subscription() to authenticated;
