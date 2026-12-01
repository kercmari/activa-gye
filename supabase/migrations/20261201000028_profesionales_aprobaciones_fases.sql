-- Migración 28 (ronda 18, XK1): Profesionales, Aprobaciones y Fases solo para la dueña.
-- Fuente: docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md (manda) y
-- docs/superpowers/plans/2026-12-01-ronda18-profesionales-aprobaciones-fases.md (sección SQL).
-- Las migraciones anteriores no se tocan: aquí se redefinen funciones copiando su última versión
-- y cambiando solo lo pedido.

-- ============ Quién gestiona las fases ============
alter table public.profiles
  add column if not exists manages_phases boolean not null default false;

-- Nadie la cambia desde la app. Un trigger guardia la congela salvo para postgres/service_role
-- (mismo patrón que protect_nutri_fields de la migración 10). El revoke de columna queda como
-- defensa extra; el trigger es lo que de verdad protege, porque el privilegio de tabla de
-- authenticated ya cubre la columna.
revoke update (manages_phases) on public.profiles from anon, authenticated;

create or replace function public.protect_manages_phases() returns trigger
language plpgsql as $$
begin
  if new.manages_phases is distinct from old.manages_phases
     and current_user not in ('postgres', 'service_role') then
    raise exception 'ROL_PROTEGIDO' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists profiles_protect_manages_phases on public.profiles;
create trigger profiles_protect_manages_phases before update on public.profiles
  for each row execute function public.protect_manages_phases();

-- Admin que puede cambiar las fases y el cupo de pacientes (la dueña).
create or replace function public.manages_phases() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin()
         and coalesce((select p.manages_phases from public.profiles p where p.id = auth.uid()), false)
$$;
revoke all on function public.manages_phases() from public, anon;
grant execute on function public.manages_phases() to authenticated;

-- ============ Fases y cupo: solo la dueña ============
-- Copia de la última versión (migración 21, 20261121000002) cambiando solo el permiso.
-- Quien no es admin sigue recibiendo SOLO_ADMIN (test 01); un admin sin manages_phases, SOLO_DUENA.
create or replace function public.admin_set_settings(p_phase1 bool, p_phase2 bool, p_phase3 bool, p_patient_limit int)
returns json
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'SOLO_ADMIN' using errcode = '42501'; end if;
  if not public.manages_phases() then raise exception 'SOLO_DUENA' using errcode = '42501'; end if;
  update public.app_settings
     set phase1 = p_phase1, phase2 = p_phase2, phase3 = p_phase3, patient_limit = p_patient_limit
   where id = 1;
  return public.get_public_settings();
end $$;

-- ============ Paciente cambia de nutricionista ============
create or replace function public.change_my_nutritionist(p_nutri uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_sub public.patient_subscriptions;
  v_prev uuid;
begin
  if v_uid is null then raise exception 'SIN_SESION' using errcode = '42501'; end if;
  if not public.phase_on(2) then raise exception 'FASE_NO_ACTIVA' using errcode = 'P0001'; end if;

  select * into v_sub from public.patient_subscriptions s
   where s.patient_id = v_uid and s.status = 'activa' and s.current_period_end > now()
   order by s.created_at desc limit 1;
  if not found then raise exception 'SIN_SUSCRIPCION' using errcode = 'P0001'; end if;

  if p_nutri is null then raise exception 'NUTRI_NO_DISPONIBLE' using errcode = 'P0001'; end if;
  if v_sub.nutritionist_id = p_nutri then raise exception 'YA_ES_TU_NUTRI' using errcode = 'P0001'; end if;

  -- Mismo candado y mismo conteo que choose_patient_plan: sin contar a esta paciente.
  perform pg_advisory_xact_lock(hashtext(p_nutri::text));
  if not exists (select 1 from public.profiles p where p.id = p_nutri and p.role = 'nutricionista')
     or (select count(*)::int from public.care_requests c
          where c.nutritionist_id = p_nutri and c.status = 'aceptada' and c.patient_id <> v_uid)
        >= public.nutri_patient_quota(p_nutri) then
    raise exception 'NUTRI_NO_DISPONIBLE' using errcode = 'P0001';
  end if;

  -- Nutricionista que atiende hoy a la paciente (para avisarle).
  select c.nutritionist_id into v_prev from public.care_requests c
   where c.patient_id = v_uid and c.status = 'aceptada' and c.nutritionist_id is distinct from p_nutri
   limit 1;
  if v_prev is null and v_sub.nutritionist_id is distinct from p_nutri then
    v_prev := v_sub.nutritionist_id;
  end if;

  -- Orden importa por el índice de una sola solicitud activa por paciente.
  update public.care_requests c set status = 'cancelada', closed_at = now()
   where c.patient_id = v_uid and c.status = 'abierta';
  update public.care_requests c set status = 'finalizada', closed_at = now()
   where c.patient_id = v_uid and c.status = 'aceptada' and c.nutritionist_id is distinct from p_nutri;
  if not exists (select 1 from public.care_requests c
                  where c.patient_id = v_uid and c.status = 'aceptada' and c.nutritionist_id = p_nutri) then
    insert into public.care_requests (patient_id, nutritionist_id, status, message, accepted_at)
    values (v_uid, p_nutri, 'aceptada', 'Cambio de nutricionista elegido por la paciente', now());
  end if;

  update public.patient_subscriptions s set nutritionist_id = p_nutri where s.id = v_sub.id;

  perform public.notify(v_uid, 'cambio_nutricionista', 'Cambiaste de nutricionista',
                        'Tu nueva nutricionista ya te atiende desde ahora.',
                        '/mi-panel?tab=nutricionista');
  perform public.notify(p_nutri, 'cambio_nutricionista', 'Tienes un paciente nuevo',
                        'Una paciente eligió tu nombre como su nutricionista.',
                        '/nutri/pacientes');
  if v_prev is not null then
    perform public.notify(v_prev, 'cambio_nutricionista', 'Una paciente cambió de nutricionista',
                          'Una paciente de tu lista eligió a otra nutricionista.',
                          '/nutri/pacientes');
  end if;
end $$;
revoke all on function public.change_my_nutritionist(uuid) from public, anon;
grant execute on function public.change_my_nutritionist(uuid) to authenticated;

-- ============ Aprobaciones: solicitudes de nutricionista pendientes ============
-- No existía una RPC para esto (admin_review_nutri aprueba o rechaza, pero no lista).
create or replace function public.admin_pending_nutritionists() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'SOLO_ADMIN' using errcode = '42501'; end if;
  return (
    select coalesce(json_agg(json_build_object(
             'id', p.id, 'full_name', p.full_name, 'email', u.email, 'created_at', p.created_at)
           order by p.created_at), '[]'::json)
      from public.profiles p join auth.users u on u.id = p.id
     where p.nutri_status = 'pendiente'
  );
end $$;
revoke all on function public.admin_pending_nutritionists() from public, anon;
grant execute on function public.admin_pending_nutritionists() to authenticated;
