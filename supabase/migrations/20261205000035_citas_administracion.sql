-- La administración (súper admin) pide citas a cualquier profesional: psicólogo (fase 3) o cualquier
-- nutricionista (fase 2), sin suscripción, sin descontar consultas y sin el tope de 2 pendientes.
-- Copia de request_appointment de la migración 31 con esas excepciones; el paciente sigue igual.
create or replace function public.request_appointment(p_professional uuid, p_kind text, p_date date,
                                                      p_slot text, p_mode text, p_message text)
returns public.appointments
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_hoy date := (now() at time zone 'America/Guayaquil')::date;
  v_msg text := btrim(coalesce(p_message, ''));
  v_auto_on boolean;
  v_auto_reply text;
  v_auto boolean := false;
  v_at timestamptz;
  v_sub public.patient_subscriptions;
  v_row public.appointments;
  v_admin boolean;
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  select p.role::text into v_role from public.profiles p where p.id = v_uid;
  if v_role is distinct from 'usuario' and v_role is distinct from 'admin' then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  -- La administración pide citas a cualquier profesional, sin suscripción, sin gastar consultas y sin tope de pendientes.
  v_admin := v_role = 'admin';

  if not v_admin then
    select * into v_sub from public.patient_subscriptions s
     where s.patient_id = v_uid and s.status = 'activa' and s.current_period_end > now()
     order by s.created_at desc limit 1
       for update;
    if not found then
      raise exception 'SIN_SUSCRIPCION' using errcode = 'P0001';
    end if;
    if v_sub.consults_left <= 0 then
      raise exception 'SIN_CONSULTAS' using errcode = 'P0001';
    end if;
  end if;

  if p_kind not in ('psicologia', 'nutricion') then raise exception 'DATOS_INVALIDOS' using errcode = 'P0001'; end if;
  if p_kind = 'psicologia' then
    if not public.phase_on(3) then raise exception 'FASE_NO_ACTIVA' using errcode = 'P0001'; end if;
    if not exists (select 1 from public.profiles p where p.id = p_professional and p.role = 'psicologo') then
      raise exception 'PROFESIONAL_NO_VALIDO' using errcode = 'P0001';
    end if;
  else
    if not public.phase_on(2) then raise exception 'FASE_NO_ACTIVA' using errcode = 'P0001'; end if;
    if v_admin then
      if not exists (select 1 from public.profiles p where p.id = p_professional and p.role = 'nutricionista') then
        raise exception 'PROFESIONAL_NO_VALIDO' using errcode = 'P0001';
      end if;
    elsif not exists (select 1 from public.care_requests c
                    where c.patient_id = v_uid and c.status = 'aceptada' and c.nutritionist_id = p_professional) then
      raise exception 'PROFESIONAL_NO_VALIDO' using errcode = 'P0001';
    end if;
  end if;

  if p_date is null or p_date < v_hoy + 1 or p_date > v_hoy + 60 then
    raise exception 'CITA_FECHA' using errcode = 'P0001';
  end if;
  if p_slot not in ('manana', 'tarde') or p_mode not in ('online', 'presencial') then
    raise exception 'DATOS_INVALIDOS' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_uid::text || ':' || p_professional::text));
  if not v_admin and (select count(*) from public.appointments a
       where a.patient_id = v_uid and a.professional_id = p_professional and a.status = 'pendiente') >= 2 then
    raise exception 'CITA_LIMITE' using errcode = 'P0001';
  end if;
  if char_length(v_msg) not between 3 and 1000 then raise exception 'CITA_MENSAJE' using errcode = 'P0001'; end if;

  select p.auto_approve, p.auto_reply into v_auto_on, v_auto_reply
    from public.profiles p where p.id = p_professional;
  v_auto := coalesce(v_auto_on, false) and v_auto_reply is not null;
  -- Día preferido a las 9:00 (mañana) o a las 15:00 (tarde), hora de Guayaquil.
  v_at := (p_date + case when p_slot = 'manana' then time '09:00' else time '15:00' end)
          at time zone 'America/Guayaquil';

  if p_kind = 'psicologia' and not v_admin then
    perform set_config('activa.allow_psico_change', 'on', true);
    update public.profiles set preferred_psychologist = p_professional where id = v_uid;
    -- Se cierra enseguida: el ajuste es local a la transacción y no debe seguir abierto.
    perform set_config('activa.allow_psico_change', 'off', true);
  end if;

  if not v_admin then
    update public.patient_subscriptions s set consults_left = s.consults_left - 1 where s.id = v_sub.id;
  end if;

  insert into public.appointments (patient_id, professional_id, kind, preferred_date, slot, mode, status, scheduled_at, subscription_id)
  values (v_uid, p_professional, p_kind, p_date, p_slot, p_mode,
          case when v_auto then 'aprobada' else 'pendiente' end,
          case when v_auto then v_at end, v_sub.id)
  returning * into v_row;

  insert into public.appointment_messages (appointment_id, sender_id, body, event, is_auto, created_at)
  values (v_row.id, v_uid, v_msg, 'solicitud', false, now());

  if v_auto then
    insert into public.appointment_messages (appointment_id, sender_id, body, event, is_auto, created_at)
    values (v_row.id, p_professional, v_auto_reply, 'aprobada', true, now() + interval '1 second');
    perform public.notify_cita(v_uid, v_row.id, 'Tu cita fue aprobada',
                               'Tu cita quedó aprobada. Revisa el chat para ver los detalles.');
    perform public.notify_cita(p_professional, v_row.id, 'Cita aprobada automáticamente',
                               'Se aprobó una cita nueva con tu respuesta automática.');
  else
    perform public.notify_cita(p_professional, v_row.id, 'Nueva solicitud de cita',
                               'Tienes una solicitud de cita nueva. Revísala y respóndela.');
  end if;

  return v_row;
end $$;
revoke all on function public.request_appointment(uuid, text, date, text, text, text) from public, anon;
grant execute on function public.request_appointment(uuid, text, date, text, text, text) to authenticated;
