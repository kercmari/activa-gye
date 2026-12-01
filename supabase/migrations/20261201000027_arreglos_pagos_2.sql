-- Migración 27 (ronda 15, XC3): corrige el hallazgo BLOCKING de RC2 en mark_invoice_paid.
-- Caso: la paciente ya tiene una solicitud abierta o aceptada (con otra nutricionista) y la elegida se llena
-- antes de aprobar. La migración 26 dejaba patient_subscriptions.nutritionist_id con la elegida sin cupo.
-- Arreglo: el nutricionista elegido queda en null siempre que no se pudo asignar (fuera del elsif).
-- Copia de la función de la 26 con ese único cambio; la forma de salida no cambia.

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
    if v_nutri is null then
      -- El elegido ya no tiene cupo (o ya no es nutricionista): el dato queda fiel, sin nutricionista asignado.
      -- Va fuera del elsif: también aplica cuando la paciente ya tenía una solicitud abierta o aceptada.
      update public.patient_subscriptions s set nutritionist_id = null where s.id = v_new_p.id;
    end if;
  end if;
end $$;
revoke all on function public.mark_invoice_paid(uuid) from public, anon;
grant execute on function public.mark_invoice_paid(uuid) to authenticated;
