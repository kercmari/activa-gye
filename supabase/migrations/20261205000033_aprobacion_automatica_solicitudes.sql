-- Ronda 22e: la aprobación automática (ronda 21, citas) también sirve para las solicitudes de nutricionista.
-- Sigue apagada por defecto (profiles.auto_approve default false, sin cambio).

-- El mensaje automático se marca para que el chat diga «Respuesta automática».
alter table public.care_request_messages add column if not exists is_auto boolean not null default false;

-- Interna: solo la llaman otras funciones (request_nutritionist). Acepta la solicitud dirigida a p_nutri
-- si tiene cupo. Con el cupo lleno o la solicitud ya no abierta para p_nutri, devuelve false sin error.
-- Misma regla de cupo que accept_care_request (migración 31), pero con p_nutri en lugar de auth.uid().
create or replace function public.auto_accept_care_request(p_id uuid, p_nutri uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_quota int;
  v_used int;
begin
  if not exists (select 1 from public.care_requests c
                  where c.id = p_id and c.status = 'abierta' and c.nutritionist_id = p_nutri) then
    return false;
  end if;
  if public.subscription_active(p_nutri) then
    -- Bloquea la suscripción vigente para que dos aceptaciones no superen el cupo.
    select p.patient_quota into v_quota
      from public.subscriptions s join public.subscription_plans p on p.id = s.plan_id
     where s.nutritionist_id = p_nutri and s.status = 'activa' and s.current_period_end > now()
     order by s.created_at desc limit 1
       for update of s;
  else
    -- Sin suscripción: cupo gratis, con un bloqueo por nutricionista.
    perform pg_advisory_xact_lock(hashtext(p_nutri::text));
    v_quota := public.nutri_patient_quota(p_nutri);
  end if;
  select count(*)::int into v_used from public.care_requests c
   where c.nutritionist_id = p_nutri and c.status = 'aceptada';
  if v_used >= coalesce(v_quota, 0) then return false; end if;

  update public.care_requests c
     set status = 'aceptada', accepted_at = now()
   where c.id = p_id and c.status = 'abierta' and c.nutritionist_id = p_nutri;
  return found;
end $$;
revoke all on function public.auto_accept_care_request(uuid, uuid) from public, anon, authenticated;

-- El paciente pide a un nutricionista con un mensaje. Una abierta se actualiza; si no, se inserta.
-- Copia de la migración 31; al final, si el nutricionista tiene la aprobación automática encendida
-- con respuesta y hay cupo, la solicitud queda aceptada con su respuesta automática.
create or replace function public.request_nutritionist(p_nutritionist uuid, p_message text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_msg text := btrim(coalesce(p_message, ''));
  v_id uuid;
  v_auto_on boolean;
  v_auto_reply text;
  r record;
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  if not public.phase_on(2) then raise exception 'FASE_NO_ACTIVA' using errcode = 'P0001'; end if;
  select p.role::text into v_role from public.profiles p where p.id = v_uid;
  if v_role is distinct from 'usuario' then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.patient_subscriptions s
                  where s.patient_id = v_uid and s.status = 'activa' and s.current_period_end > now()) then
    raise exception 'SIN_SUSCRIPCION' using errcode = 'P0001';
  end if;
  if char_length(v_msg) not between 10 and 1000 then raise exception 'SOLICITUD_MENSAJE' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.profiles p where p.id = p_nutritionist and p.role = 'nutricionista') then
    raise exception 'PROFESIONAL_NO_VALIDO' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.care_requests c where c.patient_id = v_uid and c.status = 'aceptada') then
    raise exception 'NUTRI_YA_ASIGNADO' using errcode = 'P0001';
  end if;

  -- Candado por nutricionista: dos pacientes no superan el cupo a la vez.
  perform pg_advisory_xact_lock(hashtext(p_nutritionist::text));
  if (select count(*)::int from public.care_requests c
       where c.nutritionist_id = p_nutritionist and c.status = 'aceptada')
     >= public.nutri_patient_quota(p_nutritionist) then
    raise exception 'NUTRI_SIN_CUPO' using errcode = 'P0001';
  end if;

  select c.id into v_id from public.care_requests c
   where c.patient_id = v_uid and c.status = 'abierta' for update;
  if found then
    update public.care_requests c set nutritionist_id = p_nutritionist, message = v_msg where c.id = v_id;
  else
    insert into public.care_requests (patient_id, nutritionist_id, status, message)
    values (v_uid, p_nutritionist, 'abierta', v_msg)
    returning id into v_id;
  end if;

  insert into public.care_request_messages (care_request_id, sender_id, body, event)
  values (v_id, v_uid, v_msg, 'solicitud');

  perform public.notify_solicitud(p_nutritionist, v_id, 'Nueva solicitud de un paciente',
                                  'Un paciente te pidió atención. Revisa su mensaje.');
  for r in select p.id from public.profiles p where p.role = 'admin' loop
    perform public.notify_solicitud(r.id, v_id, 'Nueva solicitud de nutricionista',
                                    'Un paciente pidió a un nutricionista.');
  end loop;

  -- Aprobación automática: solo con el interruptor encendido, respuesta guardada y cupo libre.
  select p.auto_approve, p.auto_reply into v_auto_on, v_auto_reply
    from public.profiles p where p.id = p_nutritionist;
  if coalesce(v_auto_on, false) and v_auto_reply is not null and public.phase_on(2)
     and public.auto_accept_care_request(v_id, p_nutritionist) then
    insert into public.care_request_messages (care_request_id, sender_id, body, event, is_auto, created_at)
    values (v_id, p_nutritionist, v_auto_reply, 'aceptada', true, now() + interval '1 millisecond');
  end if;
  return v_id;
end $$;
revoke all on function public.request_nutritionist(uuid, text) from public, anon;
grant execute on function public.request_nutritionist(uuid, text) to authenticated;

-- Mensajes del hilo, en orden (copia de la migración 31) con is_auto.
create or replace function public.list_care_messages(p_id uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not exists (select 1 from public.care_requests c
                                   where c.id = p_id
                                     and (c.patient_id = v_uid or c.nutritionist_id = v_uid or public.is_admin())) then
    raise exception 'NO_PERMITIDO' using errcode = 'P0001';
  end if;
  return (
    select coalesce(json_agg(json_build_object(
             'id', m.id, 'care_request_id', m.care_request_id, 'sender_id', m.sender_id,
             'sender_name', case when s.role::text = 'admin' then 'Administración VITGO' else s.full_name end,
             'sender_role', s.role::text, 'body', m.body, 'event', m.event, 'created_at', m.created_at,
             'is_auto', m.is_auto)
           order by m.created_at, m.id), '[]'::json)
      from public.care_request_messages m join public.profiles s on s.id = m.sender_id
     where m.care_request_id = p_id
  );
end $$;
