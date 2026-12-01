-- Migración 25 (ronda 14, XB1): pagos con planes, nutricionista elegido y comprobante.
-- Fuente: docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md (manda) y
-- docs/superpowers/plans/2026-12-01-ronda14-pagos.md (sección SQL).
-- Las migraciones anteriores no se tocan: aquí se redefinen funciones copiando su última versión
-- y cambiando solo lo pedido.

-- ============ Planes por nombre (idempotente) ============
-- «Seguimiento mensual» pasa a «Plan avanzado»: $40, 10 recetas, orden 2.
update public.subscription_plans
   set name = 'Plan avanzado'
 where name = 'Seguimiento mensual'
   and not exists (select 1 from public.subscription_plans x where x.name = 'Plan avanzado');

insert into public.subscription_plans (name, monthly_price, patient_quota, sort, audience, recipe_quota, features)
values ('Plan avanzado', 40.00, 1, 2, 'paciente', 10,
        array['10 recetas de tu nutricionista al mes',
              'Calendario armado por tu nutricionista',
              'Seguimiento semanal'])
on conflict (name) do update
   set monthly_price = excluded.monthly_price,
       patient_quota = excluded.patient_quota,
       recipe_quota = excluded.recipe_quota,
       sort = excluded.sort,
       audience = excluded.audience,
       features = excluded.features;

-- «Plan básico»: $25, 5 recetas. Si ya existe, no se toca (la administradora edita precios en Admin → Planes).
insert into public.subscription_plans (name, monthly_price, patient_quota, sort, audience, recipe_quota, features)
values ('Plan básico', 25.00, 1, 1, 'paciente', 5,
        array['5 recetas de tu nutricionista al mes',
              'Calendario armado por tu nutricionista'])
on conflict (name) do nothing;

-- ============ Tablas: nutricionista elegido y comprobante ============
alter table public.patient_subscriptions
  add column if not exists nutritionist_id uuid null references public.profiles(id) on delete set null;

alter table public.invoices
  add column if not exists receipt_path text null check (char_length(receipt_path) <= 300);

-- ============ Bucket privado de comprobantes ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('comprobantes', 'comprobantes', false, 5242880,
   array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
   set public = false, file_size_limit = excluded.file_size_limit,
       allowed_mime_types = excluded.allowed_mime_types;

-- comprobantes: carpeta = id de quien paga. El dueño sube, cambia y ve; admin ve. El nutricionista no lee.
drop policy if exists comprobantes_read on storage.objects;
create policy comprobantes_read on storage.objects for select to authenticated
  using (bucket_id = 'comprobantes'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
drop policy if exists comprobantes_insert on storage.objects;
create policy comprobantes_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'comprobantes' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists comprobantes_update on storage.objects;
create policy comprobantes_update on storage.objects for update to authenticated
  using (bucket_id = 'comprobantes' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'comprobantes' and (storage.foldername(name))[1] = auth.uid()::text);

-- ============ Nutricionistas con cupo para el paciente ============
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
                   where c.nutritionist_id = p.id and c.status = 'aceptada') as free_slots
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

-- ============ Elegir plan: con nutricionista opcional ============
-- Se borra la versión de un argumento; la nueva tiene p_nutri por defecto null, así que la llamada vieja sigue funcionando.
drop function if exists public.choose_patient_plan(uuid);
create function public.choose_patient_plan(p_plan uuid, p_nutri uuid default null) returns public.invoices
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_plan public.subscription_plans;
  v_sub uuid;
  v_row public.invoices;
begin
  if v_uid is null then raise exception 'SIN_SESION' using errcode = '42501'; end if;
  if not public.phase_on(2) then raise exception 'FASE_NO_ACTIVA' using errcode = 'P0001'; end if;
  select * into v_plan from public.subscription_plans p
   where p.id = p_plan and p.active and p.audience = 'paciente';
  if not found then raise exception 'NO_EXISTE' using errcode = 'P0001'; end if;

  -- Nutricionista elegido: debe ser nutricionista y tener cupo (lo mismo que cuenta la aprobación).
  if p_nutri is not null then
    perform pg_advisory_xact_lock(hashtext(p_nutri::text));
    if not exists (select 1 from public.profiles p where p.id = p_nutri and p.role = 'nutricionista')
       or (select count(*)::int from public.care_requests c
            where c.nutritionist_id = p_nutri and c.status = 'aceptada' and c.patient_id <> v_uid)
          >= public.nutri_patient_quota(p_nutri) then
      raise exception 'NUTRI_NO_DISPONIBLE' using errcode = 'P0001';
    end if;
  end if;

  -- Una suscripción activa cuyo período terminó queda vencida.
  update public.patient_subscriptions s set status = 'vencida'
   where s.patient_id = v_uid and s.status = 'activa' and s.current_period_end <= now();

  -- Si había una elección pendiente, se anula junto con su factura.
  update public.invoices i set status = 'anulada'
   where i.payer_id = v_uid and i.kind = 'suscripcion_paciente' and i.status in ('pendiente', 'reportada')
     and i.patient_subscription_id in (select s.id from public.patient_subscriptions s
                                        where s.patient_id = v_uid and s.status = 'pendiente');
  update public.patient_subscriptions s set status = 'cancelada'
   where s.patient_id = v_uid and s.status = 'pendiente';

  insert into public.patient_subscriptions (patient_id, plan_id, status, nutritionist_id)
  values (v_uid, v_plan.id, 'pendiente', p_nutri)
  returning id into v_sub;

  insert into public.invoices (payer_id, payee_id, kind, patient_subscription_id, concept, amount)
  values (v_uid, null, 'suscripcion_paciente', v_sub,
          v_plan.name || ' – 1 mes', v_plan.monthly_price)
  returning * into v_row;
  return v_row;
end $$;
revoke all on function public.choose_patient_plan(uuid, uuid) from public, anon;
grant execute on function public.choose_patient_plan(uuid, uuid) to authenticated;

-- ============ Comprobante de la suscripción: número y archivo ============
create or replace function public.report_subscription_receipt(p_invoice uuid, p_reference text, p_path text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_ref text := trim(coalesce(p_reference, ''));
  v_inv public.invoices;
begin
  if auth.uid() is null then raise exception 'SIN_SESION' using errcode = '42501'; end if;
  select * into v_inv from public.invoices i where i.id = p_invoice;
  if not found or v_inv.payer_id <> auth.uid() or v_inv.kind <> 'suscripcion_paciente' then
    raise exception 'NO_PERMITIDO' using errcode = '42501';
  end if;
  if v_inv.status not in ('pendiente', 'reportada') then
    raise exception 'ESTADO_INVALIDO' using errcode = 'P0001';
  end if;
  if p_path is null or left(p_path, char_length(auth.uid()::text) + 1) <> auth.uid()::text || '/'
     or position('..' in p_path) > 0 then
    raise exception 'COMPROBANTE_RUTA' using errcode = 'P0001';
  end if;
  if char_length(v_ref) not between 4 and 100 then
    raise exception 'COMPROBANTE_NUMERO' using errcode = 'P0001';
  end if;
  update public.invoices i
     set status = 'reportada', payment_reference = v_ref, receipt_path = p_path, reported_at = now()
   where i.id = p_invoice;
end $$;
revoke all on function public.report_subscription_receipt(uuid, text, text) from public, anon;
grant execute on function public.report_subscription_receipt(uuid, text, text) to authenticated;

-- ============ Aprobar una factura de suscripción (rama paciente con nutricionista elegido) ============
-- Copia de la última versión (migración 12) con la asignación directa al aprobar.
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
    end if;
  end if;
end $$;
revoke all on function public.mark_invoice_paid(uuid) from public, anon;
grant execute on function public.mark_invoice_paid(uuid) to authenticated;

-- ============ Mi suscripción de paciente: con su nutricionista ============
drop function if exists public.my_patient_subscription();
create function public.my_patient_subscription()
returns table (id uuid, plan_id uuid, plan_name text, monthly_price numeric,
               status text, current_period_end timestamptz, created_at timestamptz, recipes_left int,
               nutritionist_id uuid, nutritionist_name text)
language sql stable security definer set search_path = public as $$
  select s.id, s.plan_id, p.name, p.monthly_price,
         case when s.status = 'activa' and s.current_period_end <= now() then 'vencida'
              else s.status end as status,
         s.current_period_end, s.created_at, s.recipes_left,
         s.nutritionist_id, n.full_name as nutritionist_name
    from public.patient_subscriptions s
    join public.subscription_plans p on p.id = s.plan_id
    left join public.profiles n on n.id = s.nutritionist_id
   where s.patient_id = auth.uid() and s.status <> 'cancelada'
   order by (s.status = 'activa') desc, s.created_at desc
   limit 1
$$;
revoke all on function public.my_patient_subscription() from public, anon;
grant execute on function public.my_patient_subscription() to authenticated;

-- ============ Admin → Suscripciones: nutricionista elegido y comprobante ============
-- Copia de la última versión (migración 20261129000020) sumando receipt_path y nutritionist_name.
create or replace function public.admin_subscriptions_overview() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'SOLO_ADMIN' using errcode = '42501'; end if;
  return (
    with todas as (
      select 'nutricionista'::text as audience, s.id, s.nutritionist_id as user_id, s.plan_id, s.status,
             s.current_period_end as period_end, s.created_at, null::int as recipes_left,
             null::uuid as chosen_nutritionist_id
        from public.subscriptions s
      union all
      select 'paciente'::text, s.id, s.patient_id, s.plan_id, s.status,
             s.current_period_end, s.created_at, s.recipes_left, s.nutritionist_id
        from public.patient_subscriptions s
    ), filas as (
      select t.*, pl.name as plan_name, pl.monthly_price,
             (select i.id from public.invoices i
               where i.subscription_id = t.id or i.patient_subscription_id = t.id
               order by (i.status in ('pendiente', 'reportada')) desc, i.created_at desc
               limit 1) as invoice_id,
             pr.full_name, u.email, nu.full_name as nutritionist_name
        from todas t
        join public.subscription_plans pl on pl.id = t.plan_id
        left join public.profiles pr on pr.id = t.user_id
        left join public.profiles nu on nu.id = t.chosen_nutritionist_id
        left join auth.users u on u.id = t.user_id
    ), filas2 as (
      select f.*, coalesce(inv.amount, f.monthly_price) as amount,
             inv.payment_reference, inv.status as invoice_status, inv.receipt_path
        from filas f left join public.invoices inv on inv.id = f.invoice_id
    )
    select json_build_object(
      'pending', coalesce((select json_agg(json_build_object(
                    'invoice_id', f.invoice_id, 'subscription_id', f.id, 'audience', f.audience,
                    'user_id', f.user_id, 'full_name', f.full_name, 'email', f.email,
                    'plan_name', f.plan_name, 'amount', f.amount, 'status', f.status,
                    'created_at', f.created_at, 'period_end', f.period_end, 'recipes_left', f.recipes_left,
                    'payment_reference', f.payment_reference, 'invoice_status', f.invoice_status,
                    'receipt_path', f.receipt_path, 'nutritionist_name', f.nutritionist_name)
                  order by f.created_at)
             from filas2 f
            where f.status = 'pendiente' and f.invoice_id is not null), '[]'::json),
      'active', coalesce((select json_agg(json_build_object(
                    'invoice_id', f.invoice_id, 'subscription_id', f.id, 'audience', f.audience,
                    'user_id', f.user_id, 'full_name', f.full_name, 'email', f.email,
                    'plan_name', f.plan_name, 'amount', f.amount, 'status', f.status,
                    'created_at', f.created_at, 'period_end', f.period_end, 'recipes_left', f.recipes_left,
                    'payment_reference', f.payment_reference, 'invoice_status', f.invoice_status,
                    'receipt_path', f.receipt_path, 'nutritionist_name', f.nutritionist_name)
                  order by f.period_end)
             from filas2 f
            where f.status = 'activa'), '[]'::json))
  );
end $$;
revoke all on function public.admin_subscriptions_overview() from public, anon;
grant execute on function public.admin_subscriptions_overview() to authenticated;
