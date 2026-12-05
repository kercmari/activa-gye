-- Migración 29 (ronda 21, XA1): psicólogos con cuenta, citas con chat y aprobación automática.
-- Fuente: docs/superpowers/plans/2026-12-04-ronda21-psicologos-citas.md (sección 6 manda).
-- Las migraciones anteriores no se tocan: aquí se redefinen funciones copiando su última versión
-- y cambiando solo lo pedido.
-- Nota: 'psicologo' se añade al enum en esta misma migración; por eso las funciones usan plpgsql
-- (el literal se evalúa al ejecutarse, no al crearse) y no se usa el valor en SQL directo.

-- ============ Rol psicólogo ============
alter type public.app_role add value if not exists 'psicologo';

-- requested_role acepta 'psicologo'. nutri_status se reutiliza como estado de la solicitud de
-- cualquier profesional (pendiente / aprobado / rechazado).
alter table public.profiles drop constraint if exists profiles_requested_role_check;
alter table public.profiles add constraint profiles_requested_role_check
  check (requested_role in ('nutricionista', 'psicologo'));

alter table public.profiles
  add column if not exists specialty text null check (char_length(specialty) <= 80),
  add column if not exists years_experience int null check (years_experience between 0 and 60),
  add column if not exists bio text null check (char_length(bio) <= 300),
  add column if not exists preferred_psychologist uuid null references public.profiles(id) on delete set null,
  add column if not exists auto_approve boolean not null default false,
  add column if not exists auto_reply text null check (char_length(auto_reply) between 3 and 500);

-- ============ Congeladas para el update directo ============
-- preferred_psychologist, auto_approve y auto_reply solo cambian desde las RPC de este archivo,
-- que activan el interruptor local 'activa.allow_psico_change'. El trigger es lo que protege.
create or replace function public.protect_psico_fields() returns trigger
language plpgsql as $$
begin
  if (new.preferred_psychologist is distinct from old.preferred_psychologist
      or new.auto_approve is distinct from old.auto_approve
      or new.auto_reply is distinct from old.auto_reply)
     and current_setting('activa.allow_psico_change', true) is distinct from 'on' then
    raise exception 'ROL_PROTEGIDO' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists profiles_protect_psico on public.profiles;
create trigger profiles_protect_psico before update on public.profiles
  for each row execute function public.protect_psico_fields();

-- ============ Alta: psicólogo (solo con la fase 3) ============
-- Copia de handle_new_user (migración 22, 20261122000011); se añade account_type 'psicologo'.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  bd date := nullif(new.raw_user_meta_data ->> 'birth_date', '')::date;
  tipo text := coalesce(nullif(new.raw_user_meta_data ->> 'account_type', ''), 'paciente');
  esp text := nullif(btrim(new.raw_user_meta_data ->> 'specialty'), '');
  anios int := case when (new.raw_user_meta_data ->> 'years_experience') ~ '^[0-9]{1,2}$'
                    then (new.raw_user_meta_data ->> 'years_experience')::int end;
begin
  if bd is not null and bd > (current_date - interval '16 years') then
    raise exception 'MENOR_DE_16' using errcode = 'P0001';
  end if;
  if tipo not in ('paciente', 'nutricionista', 'psicologo') then
    raise exception 'DATOS_INVALIDOS' using errcode = 'P0001';
  end if;
  if tipo = 'psicologo' and not public.phase_on(3) then
    raise exception 'FASE_NO_ACTIVA' using errcode = 'P0001';
  end if;
  if tipo = 'paciente' and not public.phase_on(3)
     and (select count(*) from public.profiles
           where role = 'usuario' and (requested_role is null or nutri_status = 'rechazado'))
         >= (select s.patient_limit from public.app_settings s where s.id = 1) then
    raise exception 'CUPO_LLENO' using errcode = 'P0001';
  end if;
  if tipo = 'nutricionista' then
    insert into public.profiles (id, full_name, birth_date, requested_role, nutri_status)
    values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), bd, 'nutricionista', 'pendiente');
  elsif tipo = 'psicologo' then
    if esp is null or char_length(esp) not between 3 and 80 or anios is null or anios not between 0 and 60 then
      raise exception 'DATOS_INVALIDOS' using errcode = 'P0001';
    end if;
    insert into public.profiles (id, full_name, birth_date, requested_role, nutri_status, specialty, years_experience)
    values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), bd, 'psicologo', 'pendiente', esp, anios);
  else
    insert into public.profiles (id, full_name, birth_date)
    values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), bd);
  end if;
  return new;
end $$;

-- ============ Aprobación: el rol pedido ============
-- Copia de admin_review_nutri (migración 10); al aprobar pone role = requested_role.
create or replace function public.admin_review_nutri(target uuid, approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  st text;
  rol text;
begin
  if not public.is_admin() then raise exception 'SOLO_ADMIN' using errcode = '42501'; end if;
  select p.nutri_status, coalesce(p.requested_role, 'nutricionista') into st, rol
    from public.profiles p where p.id = target for update;
  if st is distinct from 'pendiente' then raise exception 'SIN_SOLICITUD' using errcode = 'P0001'; end if;
  perform set_config('activa.allow_role_change', 'on', true);
  if approve then
    update public.profiles set role = rol::public.app_role, nutri_status = 'aprobado' where id = target;
    if rol = 'psicologo' then
      insert into public.notifications (user_id, kind, title, body, link)
      values (target, 'nutri_solicitud', 'Tu cuenta de psicólogo fue aprobada',
              'Ya puedes atender a tus pacientes desde tu panel.', '/psico');
    else
      insert into public.notifications (user_id, kind, title, body, link)
      values (target, 'nutri_solicitud', 'Tu cuenta de nutricionista fue aprobada',
              'Ya puedes atender pacientes desde tu panel.', '/perfil');
    end if;
  else
    update public.profiles set nutri_status = 'rechazado' where id = target;
    insert into public.notifications (user_id, kind, title, body, link)
    values (target, 'nutri_solicitud', 'Tu solicitud de profesional no fue aprobada',
            'Sigues con tu cuenta de paciente. Escríbenos si quieres revisarla.', '/contacto');
  end if;
  -- Se cierra el permiso del cambio de rol: el ajuste es local a la transacción.
  perform set_config('activa.allow_role_change', 'off', true);
end $$;

-- ============ Aprobaciones: también los psicólogos pendientes ============
-- Misma firma (json); se agregan requested_role y specialty.
create or replace function public.admin_pending_nutritionists() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'SOLO_ADMIN' using errcode = '42501'; end if;
  return (
    select coalesce(json_agg(json_build_object(
             'id', p.id, 'full_name', p.full_name, 'email', u.email, 'created_at', p.created_at,
             'requested_role', coalesce(p.requested_role, 'nutricionista'), 'specialty', p.specialty)
           order by p.created_at), '[]'::json)
      from public.profiles p join auth.users u on u.id = p.id
     where p.nutri_status = 'pendiente'
  );
end $$;

-- ============ Tablas ============
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  professional_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('psicologia', 'nutricion')),
  preferred_date date not null,
  slot text not null check (slot in ('manana', 'tarde')),
  mode text not null check (mode in ('online', 'presencial')),
  status text not null default 'pendiente' check (status in ('pendiente', 'aprobada', 'rechazada', 'cancelada')),
  scheduled_at timestamptz null,
  cancelled_by uuid null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists appointments_patient_idx on public.appointments(patient_id, status);
create index if not exists appointments_professional_idx on public.appointments(professional_id, status);

alter table public.appointments enable row level security;
drop policy if exists appointments_read on public.appointments;
create policy appointments_read on public.appointments for select to authenticated
  using (patient_id = auth.uid() or professional_id = auth.uid());
-- Sin escritura directa: solo por RPC. La administración no lee las citas (atención de salud).
revoke all on public.appointments from anon, authenticated;
grant select on public.appointments to authenticated;

create table if not exists public.appointment_messages (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  sender_id uuid not null references public.profiles(id),
  body text not null check (char_length(body) between 1 and 1000),
  event text null check (event in ('solicitud', 'aprobada', 'rechazada', 'cancelada')),
  is_auto boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists appointment_messages_idx on public.appointment_messages(appointment_id, created_at);

alter table public.appointment_messages enable row level security;
drop policy if exists appointment_messages_read on public.appointment_messages;
create policy appointment_messages_read on public.appointment_messages for select to authenticated
  using (exists (select 1 from public.appointments a
                  where a.id = appointment_messages.appointment_id
                    and (a.patient_id = auth.uid() or a.professional_id = auth.uid())));
revoke all on public.appointment_messages from anon, authenticated;
grant select on public.appointment_messages to authenticated;

-- ============ Avisos sin duplicar ============
-- Si ya hay un aviso sin leer de la misma cita, se actualiza; si no, se crea.
create or replace function public.notify_cita(p_user uuid, p_appt uuid, p_title text, p_body text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.notifications n
     set title = p_title, body = p_body, created_at = now()
   where n.user_id = p_user and n.kind = 'cita' and n.read_at is null
     and n.link = '/citas/' || p_appt::text;
  if not found then
    insert into public.notifications (user_id, kind, title, body, link)
    values (p_user, 'cita', p_title, p_body, '/citas/' || p_appt::text);
  end if;
end $$;
revoke all on function public.notify_cita(uuid, uuid, text, text) from public, anon, authenticated;

-- ============ Vitrina: psicólogos aprobados (pública) ============
create or replace function public.list_psychologists() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.phase_on(3) then return '[]'::json; end if;
  return (
    select coalesce(json_agg(json_build_object(
             'id', p.id, 'full_name', p.full_name, 'avatar_url', p.avatar_path,
             'specialty', p.specialty, 'years_experience', p.years_experience, 'bio', p.bio,
             'appointments_done', (select count(*)::int from public.appointments a
                                    where a.professional_id = p.id and a.status = 'aprobada'
                                      and a.scheduled_at < now()))
           order by p.full_name), '[]'::json)
      from public.profiles p
     where p.role = 'psicologo'
  );
end $$;

-- ============ Perfil profesional (especialidad, años, bio) ============
create or replace function public.update_my_professional_info(p_specialty text, p_years int, p_bio text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_esp text := nullif(btrim(coalesce(p_specialty, '')), '');
  v_bio text := nullif(btrim(coalesce(p_bio, '')), '');
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  select p.role::text into v_role from public.profiles p where p.id = v_uid;
  if v_role not in ('psicologo', 'nutricionista') then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  if v_role = 'psicologo' and (v_esp is null or char_length(v_esp) not between 3 and 80) then
    raise exception 'DATOS_INVALIDOS' using errcode = 'P0001';
  end if;
  if v_esp is not null and char_length(v_esp) > 80 then raise exception 'DATOS_INVALIDOS' using errcode = 'P0001'; end if;
  if p_years is not null and p_years not between 0 and 60 then raise exception 'DATOS_INVALIDOS' using errcode = 'P0001'; end if;
  if v_bio is not null and char_length(v_bio) > 300 then raise exception 'DATOS_INVALIDOS' using errcode = 'P0001'; end if;
  update public.profiles
     set specialty = v_esp, years_experience = p_years, bio = v_bio
   where id = v_uid;
end $$;

-- ============ Aprobación automática ============
create or replace function public.set_my_auto_approval(p_on boolean, p_reply text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_reply text := btrim(coalesce(p_reply, ''));
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  select p.role::text into v_role from public.profiles p where p.id = v_uid;
  if v_role not in ('psicologo', 'nutricionista') then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  if p_on and char_length(v_reply) not between 3 and 500 then
    raise exception 'CITA_MENSAJE' using errcode = 'P0001';
  end if;
  perform set_config('activa.allow_psico_change', 'on', true);
  update public.profiles
     set auto_approve = coalesce(p_on, false),
         auto_reply = case when char_length(v_reply) between 3 and 500 then v_reply else auto_reply end
   where id = v_uid;
  perform set_config('activa.allow_psico_change', 'off', true);
end $$;

create or replace function public.my_auto_approval() returns json
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_on boolean;
  v_reply text;
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  select p.role::text, p.auto_approve, p.auto_reply into v_role, v_on, v_reply
    from public.profiles p where p.id = v_uid;
  if v_role not in ('psicologo', 'nutricionista') then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  return json_build_object('on', coalesce(v_on, false), 'reply', v_reply);
end $$;

-- ============ Pedir una cita (paciente) ============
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
  v_row public.appointments;
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  select p.role::text into v_role from public.profiles p where p.id = v_uid;
  if v_role is distinct from 'usuario' then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;

  if not exists (select 1 from public.patient_subscriptions s
                  where s.patient_id = v_uid and s.status = 'activa' and s.current_period_end > now()) then
    raise exception 'SIN_SUSCRIPCION' using errcode = 'P0001';
  end if;

  if p_kind not in ('psicologia', 'nutricion') then raise exception 'DATOS_INVALIDOS' using errcode = 'P0001'; end if;
  if p_kind = 'psicologia' then
    if not public.phase_on(3) then raise exception 'FASE_NO_ACTIVA' using errcode = 'P0001'; end if;
    if not exists (select 1 from public.profiles p where p.id = p_professional and p.role = 'psicologo') then
      raise exception 'PROFESIONAL_NO_VALIDO' using errcode = 'P0001';
    end if;
  else
    if not public.phase_on(2) then raise exception 'FASE_NO_ACTIVA' using errcode = 'P0001'; end if;
    if not exists (select 1 from public.care_requests c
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
  if (select count(*) from public.appointments a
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

  if p_kind = 'psicologia' then
    perform set_config('activa.allow_psico_change', 'on', true);
    update public.profiles set preferred_psychologist = p_professional where id = v_uid;
    -- Se cierra enseguida: el ajuste es local a la transacción y no debe seguir abierto.
    perform set_config('activa.allow_psico_change', 'off', true);
  end if;

  insert into public.appointments (patient_id, professional_id, kind, preferred_date, slot, mode, status, scheduled_at)
  values (v_uid, p_professional, p_kind, p_date, p_slot, p_mode,
          case when v_auto then 'aprobada' else 'pendiente' end,
          case when v_auto then v_at end)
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

-- ============ Mis citas ============
create or replace function public.list_my_appointments() returns json
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  return (
    with citas as (
      select a.*,
             case when a.patient_id = v_uid then a.professional_id else a.patient_id end as other_id,
             case when a.patient_id = v_uid then 'paciente' else 'profesional' end as my_role,
             coalesce((select max(m.created_at) from public.appointment_messages m
                        where m.appointment_id = a.id), a.created_at) as last_at
        from public.appointments a
       where a.patient_id = v_uid or a.professional_id = v_uid
    )
    select coalesce(json_agg(json_build_object(
             'id', c.id, 'kind', c.kind, 'status', c.status,
             'preferred_date', c.preferred_date, 'slot', c.slot, 'mode', c.mode,
             'scheduled_at', c.scheduled_at, 'my_role', c.my_role,
             'other_id', c.other_id, 'other_name', o.full_name, 'other_avatar_url', o.avatar_path,
             'last_message_at', c.last_at, 'unread', 0)
           order by (case when c.status = 'pendiente' then 0
                          when c.status = 'aprobada' and c.scheduled_at >= now() then 1
                          else 2 end),
                    c.last_at desc), '[]'::json)
      from citas c join public.profiles o on o.id = c.other_id
  );
end $$;

-- ============ Una cita (solo participantes) ============
create or replace function public.get_appointment(p_id uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_row public.appointments;
  v_other public.profiles;
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  select * into v_row from public.appointments a
   where a.id = p_id and (a.patient_id = v_uid or a.professional_id = v_uid);
  if not found then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  select * into v_other from public.profiles p
   where p.id = case when v_row.patient_id = v_uid then v_row.professional_id else v_row.patient_id end;
  return json_build_object(
    'id', v_row.id, 'kind', v_row.kind, 'status', v_row.status,
    'preferred_date', v_row.preferred_date, 'slot', v_row.slot, 'mode', v_row.mode,
    'scheduled_at', v_row.scheduled_at, 'cancelled_by', v_row.cancelled_by,
    'created_at', v_row.created_at, 'my_role', case when v_row.patient_id = v_uid then 'paciente' else 'profesional' end,
    'chat_open', v_row.status in ('pendiente', 'aprobada'),
    'other_id', v_other.id, 'other_name', v_other.full_name, 'other_avatar_url', v_other.avatar_path,
    'other_specialty', v_other.specialty);
end $$;

-- ============ Chat de una cita ============
create or replace function public.list_appointment_messages(p_id uuid) returns setof public.appointment_messages
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not exists (select 1 from public.appointments a
                                   where a.id = p_id and (a.patient_id = v_uid or a.professional_id = v_uid)) then
    raise exception 'NO_PERMITIDO' using errcode = 'P0001';
  end if;
  return query
    select m.* from public.appointment_messages m
     where m.appointment_id = p_id
     order by m.created_at, m.id;
end $$;

create or replace function public.send_appointment_message(p_id uuid, p_body text) returns public.appointment_messages
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_row public.appointments;
  v_body text := btrim(coalesce(p_body, ''));
  v_msg public.appointment_messages;
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  select * into v_row from public.appointments a
   where a.id = p_id and (a.patient_id = v_uid or a.professional_id = v_uid) for update;
  if not found then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  if v_row.status not in ('pendiente', 'aprobada') then raise exception 'CHAT_CERRADO' using errcode = 'P0001'; end if;
  if char_length(v_body) not between 1 and 1000 then raise exception 'CITA_MENSAJE' using errcode = 'P0001'; end if;

  insert into public.appointment_messages (appointment_id, sender_id, body)
  values (p_id, v_uid, v_body)
  returning * into v_msg;

  perform public.notify_cita(
    case when v_row.patient_id = v_uid then v_row.professional_id else v_row.patient_id end, p_id,
    'Mensaje nuevo en tu cita', 'Tienes un mensaje nuevo en el chat de tu cita.');
  return v_msg;
end $$;

-- ============ Responder una solicitud (profesional) ============
create or replace function public.respond_appointment(p_id uuid, p_approve boolean, p_message text,
                                                      p_at timestamptz default null)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_row public.appointments;
  v_msg text := btrim(coalesce(p_message, ''));
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  select * into v_row from public.appointments a
   where a.id = p_id and a.professional_id = v_uid for update;
  if not found then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  if v_row.status <> 'pendiente' then raise exception 'ESTADO_INVALIDO' using errcode = 'P0001'; end if;
  if p_approve and (p_at is null or p_at <= now()) then raise exception 'CITA_FECHA' using errcode = 'P0001'; end if;
  if char_length(v_msg) not between 3 and 1000 then raise exception 'CITA_MENSAJE' using errcode = 'P0001'; end if;

  update public.appointments a
     set status = case when p_approve then 'aprobada' else 'rechazada' end,
         scheduled_at = case when p_approve then p_at else null end,
         updated_at = now()
   where a.id = p_id;

  insert into public.appointment_messages (appointment_id, sender_id, body, event)
  values (p_id, v_uid, v_msg, case when p_approve then 'aprobada' else 'rechazada' end);

  if p_approve then
    perform public.notify_cita(v_row.patient_id, p_id, 'Tu cita fue aprobada',
                               'Tu cita quedó aprobada. Revisa el chat para ver los detalles.');
  else
    perform public.notify_cita(v_row.patient_id, p_id, 'Tu cita no fue aprobada',
                               'El profesional respondió en el chat de tu cita.');
  end if;
end $$;

-- ============ Cancelar una cita (participantes) ============
create or replace function public.cancel_appointment(p_id uuid, p_message text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_row public.appointments;
  v_msg text := btrim(coalesce(p_message, ''));
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  select * into v_row from public.appointments a
   where a.id = p_id and (a.patient_id = v_uid or a.professional_id = v_uid) for update;
  if not found then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  if not (v_row.status = 'pendiente' or (v_row.status = 'aprobada' and v_row.scheduled_at > now())) then
    raise exception 'ESTADO_INVALIDO' using errcode = 'P0001';
  end if;
  if char_length(v_msg) not between 3 and 1000 then raise exception 'CITA_MENSAJE' using errcode = 'P0001'; end if;

  update public.appointments a
     set status = 'cancelada', cancelled_by = v_uid, updated_at = now()
   where a.id = p_id;

  insert into public.appointment_messages (appointment_id, sender_id, body, event)
  values (p_id, v_uid, v_msg, 'cancelada');

  perform public.notify_cita(
    case when v_row.patient_id = v_uid then v_row.professional_id else v_row.patient_id end, p_id,
    'Cita cancelada', 'Se canceló una cita. Revisa el chat para ver el motivo.');
end $$;

-- ============ Contador de pendientes del profesional ============
create or replace function public.pending_appointments_count() returns int
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return 0; end if;
  return (select count(*)::int from public.appointments a
           where a.professional_id = v_uid and a.status = 'pendiente');
end $$;

-- ============ Permisos ============
revoke all on function public.list_psychologists() from public, anon, authenticated;
grant execute on function public.list_psychologists() to anon, authenticated;

revoke all on function public.update_my_professional_info(text, int, text) from public, anon;
grant execute on function public.update_my_professional_info(text, int, text) to authenticated;
revoke all on function public.set_my_auto_approval(boolean, text) from public, anon;
grant execute on function public.set_my_auto_approval(boolean, text) to authenticated;
revoke all on function public.my_auto_approval() from public, anon;
grant execute on function public.my_auto_approval() to authenticated;
revoke all on function public.request_appointment(uuid, text, date, text, text, text) from public, anon;
grant execute on function public.request_appointment(uuid, text, date, text, text, text) to authenticated;
revoke all on function public.list_my_appointments() from public, anon;
grant execute on function public.list_my_appointments() to authenticated;
revoke all on function public.get_appointment(uuid) from public, anon;
grant execute on function public.get_appointment(uuid) to authenticated;
revoke all on function public.list_appointment_messages(uuid) from public, anon;
grant execute on function public.list_appointment_messages(uuid) to authenticated;
revoke all on function public.send_appointment_message(uuid, text) from public, anon;
grant execute on function public.send_appointment_message(uuid, text) to authenticated;
revoke all on function public.respond_appointment(uuid, boolean, text, timestamptz) from public, anon;
grant execute on function public.respond_appointment(uuid, boolean, text, timestamptz) to authenticated;
revoke all on function public.cancel_appointment(uuid, text) from public, anon;
grant execute on function public.cancel_appointment(uuid, text) to authenticated;
revoke all on function public.pending_appointments_count() from public, anon;
grant execute on function public.pending_appointments_count() to authenticated;
revoke all on function public.admin_review_nutri(uuid, boolean) from public, anon;
grant execute on function public.admin_review_nutri(uuid, boolean) to authenticated;
revoke all on function public.admin_pending_nutritionists() from public, anon;
grant execute on function public.admin_pending_nutritionists() to authenticated;
