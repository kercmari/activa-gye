-- Pruebas de la migración 29 (ronda 21, XA1): psicólogos con cuenta, citas, chat y aprobación automática.
-- Usuarios: a25 = dueña (manages_phases); p25a = paciente con suscripción y nutricionista n25;
-- p25b = paciente sin suscripción (y tercera persona para la privacidad); p25d = paciente con suscripción;
-- n25 = nutricionista; s25 = psicóloga aprobada; s25p = psicóloga pendiente; s25x = alta sin fase.
begin;
select plan(96);

-- Actuar como un usuario autenticado, como anónimo y volver a superusuario.
create or replace function pg_temp.as_user(uid uuid) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
end $$;

create or replace function pg_temp.as_anon() returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
end $$;

create or replace function pg_temp.as_super() returns void
language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claims', '', true);
end $$;

-- Hoy en Guayaquil (la misma regla que usa la base).
create or replace function pg_temp.hoy() returns date
language sql stable as $$ select (now() at time zone 'America/Guayaquil')::date $$;

-- ============ Datos (como superusuario) ============
update public.app_settings set phase1 = true, phase2 = true, phase3 = false, patient_limit = 1000,
                               free_patient_limit = 1 where id = 1;

insert into auth.users (id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000002500', 'authenticated', 'authenticated', 'duena25@test.local', '{"full_name":"Dueña Veinticinco"}'),
  ('00000000-0000-0000-0000-000000002511', 'authenticated', 'authenticated', 'pac25a@test.local', '{"full_name":"Paciente a","birth_date":"1990-05-10"}'),
  ('00000000-0000-0000-0000-000000002512', 'authenticated', 'authenticated', 'pac25b@test.local', '{"full_name":"Paciente b","birth_date":"1991-06-11"}'),
  ('00000000-0000-0000-0000-000000002514', 'authenticated', 'authenticated', 'pac25d@test.local', '{"full_name":"Paciente d","birth_date":"1993-08-13"}'),
  ('00000000-0000-0000-0000-000000002521', 'authenticated', 'authenticated', 'nut25@test.local', '{"full_name":"Nutri 25","birth_date":"1985-03-03"}');

update public.profiles set role = 'admin', manages_phases = true where id = '00000000-0000-0000-0000-000000002500';
update public.profiles set role = 'nutricionista' where id = '00000000-0000-0000-0000-000000002521';

insert into public.patient_subscriptions (patient_id, plan_id, status, current_period_end, recipes_left, consults_left, nutritionist_id)
select v.pid, (select id from public.subscription_plans where name = 'Plan básico'), 'activa',
       now() + interval '30 days', 5, 50, v.nutri
  from (values
    ('00000000-0000-0000-0000-000000002511'::uuid, '00000000-0000-0000-0000-000000002521'::uuid),
    ('00000000-0000-0000-0000-000000002514'::uuid, null::uuid)) as v(pid, nutri);

insert into public.care_requests (patient_id, nutritionist_id, status, accepted_at)
values ('00000000-0000-0000-0000-000000002511', '00000000-0000-0000-0000-000000002521', 'aceptada', now());

-- ============ Alta de psicólogos: solo con la fase 3 ============
select throws_ok($$ insert into auth.users (id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000002539', 'authenticated', 'authenticated', 'psi25x@test.local',
   '{"full_name":"Psico sin fase","birth_date":"1984-02-02","account_type":"psicologo","specialty":"Psicología clínica","years_experience":"8"}') $$,
  'P0001', 'FASE_NO_ACTIVA', 'sin la fase 3 no hay alta de psicólogo');

update public.app_settings set phase3 = true where id = 1;

select throws_ok($$ insert into auth.users (id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000002540', 'authenticated', 'authenticated', 'psi25y@test.local',
   '{"full_name":"Psico sin especialidad","birth_date":"1984-02-02","account_type":"psicologo","specialty":"","years_experience":"8"}') $$,
  'P0001', 'DATOS_INVALIDOS', 'sin especialidad no hay alta de psicólogo');

insert into auth.users (id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000002531', 'authenticated', 'authenticated', 'psi25@test.local',
   '{"full_name":"Psicóloga Prueba 25","birth_date":"1984-02-02","account_type":"psicologo","specialty":"Psicología clínica","years_experience":"8"}'),
  ('00000000-0000-0000-0000-000000002532', 'authenticated', 'authenticated', 'psi25p@test.local',
   '{"full_name":"Psicólogo Pendiente 25","birth_date":"1982-02-02","account_type":"psicologo","specialty":"Terapia familiar","years_experience":"3"}');

select is((select requested_role from public.profiles where id = '00000000-0000-0000-0000-000000002531'), 'psicologo',
  'el alta de psicólogo pide el rol psicologo');
select is((select nutri_status from public.profiles where id = '00000000-0000-0000-0000-000000002531'), 'pendiente',
  'el psicólogo nuevo queda pendiente de revisión');
select is((select years_experience from public.profiles where id = '00000000-0000-0000-0000-000000002531'), 8,
  'el alta guarda los años de experiencia');
select is((select role::text from public.profiles where id = '00000000-0000-0000-0000-000000002531'), 'usuario',
  'antes de la aprobación el rol sigue en usuario');

-- ============ Aprobación: admin_review_nutri pone el rol pedido ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002500');
select is((select x->>'requested_role' from json_array_elements(public.admin_pending_nutritionists()) x
            where x->>'id' = '00000000-0000-0000-0000-000000002531'),
  'psicologo', 'la lista de aprobaciones muestra el rol pedido psicologo');
select is((select x->>'specialty' from json_array_elements(public.admin_pending_nutritionists()) x
            where x->>'id' = '00000000-0000-0000-0000-000000002532'),
  'Terapia familiar', 'la lista de aprobaciones muestra la especialidad');
select lives_ok($$ select public.admin_review_nutri('00000000-0000-0000-0000-000000002531', true) $$,
  'la dueña aprueba a la psicóloga');
select lives_ok($$ select public.admin_review_nutri('00000000-0000-0000-0000-000000002532', false) $$,
  'la dueña rechaza al otro psicólogo');
select pg_temp.as_super();
select is((select role::text from public.profiles where id = '00000000-0000-0000-0000-000000002531'), 'psicologo',
  'al aprobar, admin_review_nutri pone role = psicologo');
select is((select role::text from public.profiles where id = '00000000-0000-0000-0000-000000002532'), 'usuario',
  'al rechazar, el rol no cambia');

select pg_temp.as_user('00000000-0000-0000-0000-000000002531');
select throws_ok($$ select public.admin_pending_nutritionists() $$, '42501', 'SOLO_ADMIN',
  'un psicólogo no pasa las funciones de staff');
select pg_temp.as_super();

-- ============ Vitrina y privacidad ============
select pg_temp.as_anon();
select is((select count(*)::int from json_array_elements(public.list_psychologists()) x
            where x->>'id' = '00000000-0000-0000-0000-000000002531'), 1, 'anon ve la vitrina con la fase 3 encendida');
select is((select x->>'full_name' from json_array_elements(public.list_psychologists()) x
            where x->>'id' = '00000000-0000-0000-0000-000000002531'), 'Psicóloga Prueba 25',
  'la vitrina trae a la psicóloga aprobada');
select is((select count(*)::int from json_array_elements(public.list_psychologists()) x
            where x->>'id' = '00000000-0000-0000-0000-000000002532'), 0, 'la vitrina no trae a la psicóloga pendiente');
select ok(public.list_psychologists()::text not like '%@%', 'la vitrina no trae correos');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000002531', 'psicologia', pg_temp.hoy() + 1, 'manana', 'online', 'Hola, quisiera una cita') $$,
  '42501', 'permission denied for function request_appointment', 'anon no pide citas');
select throws_ok($$ select public.list_my_appointments() $$, '42501', 'permission denied for function list_my_appointments',
  'anon no lista citas');
select throws_ok($$ select count(*) from public.appointments $$, '42501', 'permission denied for table appointments',
  'anon no lee las citas');
select pg_temp.as_super();

-- ============ Bloqueo: sin suscripción no se agenda ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002512');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000002531', 'psicologia', pg_temp.hoy() + 1, 'manana', 'online', 'Hola, quisiera una cita') $$,
  'P0001', 'SIN_SUSCRIPCION', 'sin suscripción no se agenda');
select pg_temp.as_super();

-- Un psicólogo no pide citas.
select pg_temp.as_user('00000000-0000-0000-0000-000000002531');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000002531', 'psicologia', pg_temp.hoy() + 1, 'manana', 'online', 'Hola, quisiera una cita') $$,
  'P0001', 'NO_PERMITIDO', 'un psicólogo no pide citas');
select pg_temp.as_super();

-- ============ Pedir una cita (paciente con suscripción) ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002511');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000002532', 'psicologia', pg_temp.hoy() + 1, 'manana', 'online', 'Hola, quisiera una cita') $$,
  'P0001', 'PROFESIONAL_NO_VALIDO', 'no se agenda con quien no es psicólogo aprobado');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000002531', 'psicologia', pg_temp.hoy(), 'manana', 'online', 'Hola, quisiera una cita') $$,
  'P0001', 'CITA_FECHA', 'la fecha de hoy no sirve');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000002531', 'psicologia', pg_temp.hoy() + 61, 'manana', 'online', 'Hola, quisiera una cita') $$,
  'P0001', 'CITA_FECHA', 'la fecha de más de 60 días no sirve');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000002531', 'psicologia', pg_temp.hoy() + 1, 'manana', 'online', 'ab') $$,
  'P0001', 'CITA_MENSAJE', 'el mensaje de la solicitud tiene de 3 a 1000 caracteres');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000002531', 'nutricion', pg_temp.hoy() + 1, 'manana', 'online', 'Hola, quisiera una cita') $$,
  'P0001', 'PROFESIONAL_NO_VALIDO', 'la cita de nutrición solo con el nutricionista asignado');

select set_config('t25.a1', (select (public.request_appointment('00000000-0000-0000-0000-000000002531', 'psicologia',
  pg_temp.hoy() + 1, 'manana', 'online', 'Hola, quisiera una primera consulta.')).id::text), false);
select set_config('t25.a2', (select (public.request_appointment('00000000-0000-0000-0000-000000002531', 'psicologia',
  pg_temp.hoy() + 2, 'tarde', 'presencial', 'Puedo en la tarde, gracias.')).id::text), false);
select is((select status from public.appointments where id = current_setting('t25.a1')::uuid), 'pendiente',
  'sin aprobación automática la cita queda pendiente');
select is((select preferred_psychologist from public.profiles where id = '00000000-0000-0000-0000-000000002511'),
  '00000000-0000-0000-0000-000000002531'::uuid, 'la paciente queda con su psicóloga preferida');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000002531', 'psicologia', pg_temp.hoy() + 3, 'manana', 'online', 'Tercera solicitud, por favor.') $$,
  'P0001', 'CITA_LIMITE', 'como máximo 2 citas pendientes por profesional');
select pg_temp.as_super();

-- Nutrición con el nutricionista asignado, y sin fase 2 no se agenda.
select pg_temp.as_user('00000000-0000-0000-0000-000000002511');
select set_config('t25.a3', (select (public.request_appointment('00000000-0000-0000-0000-000000002521', 'nutricion',
  pg_temp.hoy() + 5, 'tarde', 'online', 'Quisiera revisar mi plan de comidas.')).id::text), false);
select is((select kind from public.appointments where id = current_setting('t25.a3')::uuid), 'nutricion',
  'la cita de nutrición se pide con el nutricionista asignado');
select pg_temp.as_super();
update public.app_settings set phase2 = false where id = 1;
select pg_temp.as_user('00000000-0000-0000-0000-000000002511');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000002521', 'nutricion', pg_temp.hoy() + 6, 'tarde', 'online', 'Quisiera revisar mi plan de comidas.') $$,
  'P0001', 'FASE_NO_ACTIVA', 'con la fase 2 apagada no se pide cita de nutrición');
select pg_temp.as_super();
update public.app_settings set phase2 = true where id = 1;

-- Con la fase 3 apagada, la psicología no se pide.
update public.app_settings set phase3 = false where id = 1;
select pg_temp.as_user('00000000-0000-0000-0000-000000002511');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000002531', 'psicologia', pg_temp.hoy() + 1, 'manana', 'online', 'Hola, quisiera una cita') $$,
  'P0001', 'FASE_NO_ACTIVA', 'con la fase 3 apagada no se pide cita de psicología');
select pg_temp.as_super();
select pg_temp.as_anon();
select is(json_array_length(public.list_psychologists()), 0, 'con la fase 3 apagada la vitrina queda vacía');
select pg_temp.as_super();
update public.app_settings set phase3 = true where id = 1;

-- ============ Nadie se pone campos protegidos con update ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002511');
select throws_ok($$ update public.profiles set preferred_psychologist = '00000000-0000-0000-0000-000000002521' where id = auth.uid() $$,
  'P0001', 'ROL_PROTEGIDO', 'una paciente no se pone psicóloga preferida con update');
select throws_ok($$ update public.profiles set role = 'psicologo' where id = auth.uid() $$,
  'P0001', 'ROL_PROTEGIDO', 'una paciente no se pone psicóloga con update');
select throws_ok($$ select public.set_my_auto_approval(true, 'Hola, te escribo por aquí') $$,
  'P0001', 'NO_PERMITIDO', 'una paciente no activa la aprobación automática');
select pg_temp.as_super();

select pg_temp.as_user('00000000-0000-0000-0000-000000002531');
select throws_ok($$ update public.profiles set auto_approve = true where id = auth.uid() $$,
  'P0001', 'ROL_PROTEGIDO', 'la psicóloga no se pone auto_approve con update');
select throws_ok($$ update public.profiles set auto_reply = 'Hola, tu cita quedó lista' where id = auth.uid() $$,
  'P0001', 'ROL_PROTEGIDO', 'la psicóloga no se pone auto_reply con update');

-- Datos del profesional (validación).
select throws_ok($$ select public.update_my_professional_info('ab', 8, 'Bio') $$,
  'P0001', 'DATOS_INVALIDOS', 'la especialidad de la psicóloga tiene de 3 a 80 caracteres');
select lives_ok($$ select public.update_my_professional_info('Psicología clínica', 9, 'Atiendo adultos y parejas.') $$,
  'la psicóloga edita su especialidad, sus años y su bio');
select is((select years_experience from public.profiles where id = '00000000-0000-0000-0000-000000002531'), 9,
  'los años de experiencia se guardan');

-- ============ Aprobación automática ============
select throws_ok($$ select public.set_my_auto_approval(true, 'ab') $$, 'P0001', 'CITA_MENSAJE',
  'la respuesta automática tiene de 3 a 500 caracteres');
select lives_ok($$ select public.set_my_auto_approval(true, '¡Hola! Tu cita quedó confirmada para el día que elegiste.') $$,
  'la psicóloga activa la aprobación automática');
select is((public.my_auto_approval()->>'on'), 'true', 'my_auto_approval devuelve on');
select is((public.my_auto_approval()->>'reply'), '¡Hola! Tu cita quedó confirmada para el día que elegiste.',
  'my_auto_approval devuelve la respuesta');
select pg_temp.as_super();

-- Paciente d: la cita queda aprobada al instante, en la tarde (15:00 Guayaquil).
select pg_temp.as_user('00000000-0000-0000-0000-000000002514');
select set_config('t25.a4', (select (public.request_appointment('00000000-0000-0000-0000-000000002531', 'psicologia',
  pg_temp.hoy() + 3, 'tarde', 'online', 'Quisiera una primera consulta, gracias.')).id::text), false);
select set_config('t25.a5', (select (public.request_appointment('00000000-0000-0000-0000-000000002531', 'psicologia',
  pg_temp.hoy() + 4, 'manana', 'online', 'Puedo en la mañana, gracias.')).id::text), false);
select pg_temp.as_super();

select is((select status from public.appointments where id = current_setting('t25.a4')::uuid), 'aprobada',
  'con la aprobación automática la cita queda aprobada al instante');
select is((select scheduled_at from public.appointments where id = current_setting('t25.a4')::uuid),
  ((pg_temp.hoy() + 3) + time '15:00') at time zone 'America/Guayaquil',
  'la aprobación automática de la tarde es a las 15:00 de Guayaquil');
select is((select scheduled_at from public.appointments where id = current_setting('t25.a5')::uuid),
  ((pg_temp.hoy() + 4) + time '09:00') at time zone 'America/Guayaquil',
  'la aprobación automática de la mañana es a las 09:00 de Guayaquil');
select is((select count(*)::int from public.appointment_messages
            where appointment_id = current_setting('t25.a4')::uuid and is_auto and event = 'aprobada'
              and body = '¡Hola! Tu cita quedó confirmada para el día que elegiste.'), 1,
  'la respuesta automática queda en el chat con is_auto y evento aprobada');
select is((select event from public.appointment_messages
            where appointment_id = current_setting('t25.a4')::uuid order by created_at, id limit 1), 'solicitud',
  'el primer mensaje del chat es la solicitud');
select is((select count(*)::int from public.notifications
            where user_id = '00000000-0000-0000-0000-000000002514' and kind = 'cita'
              and link = '/citas/' || current_setting('t25.a4')), 1,
  'la paciente recibe un aviso de la cita aprobada');
select is((select count(*)::int from public.notifications
            where user_id = '00000000-0000-0000-0000-000000002531' and kind = 'cita'
              and link = '/citas/' || current_setting('t25.a4')), 1,
  'la psicóloga recibe un aviso de la aprobación automática');

-- ============ Responder (profesional) ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002531');
select lives_ok($$ select public.respond_appointment(current_setting('t25.a1')::uuid, true, 'Te espero en el consultorio.', now() + interval '2 days') $$,
  'la psicóloga aprueba la cita con fecha y mensaje');
select throws_ok($$ select public.respond_appointment(current_setting('t25.a1')::uuid, true, 'Te espero en el consultorio.', now() + interval '2 days') $$,
  'P0001', 'ESTADO_INVALIDO', 'no se responde dos veces la misma cita');
select throws_ok($$ select public.respond_appointment(current_setting('t25.a2')::uuid, true, 'Te espero en la tarde.', null) $$,
  'P0001', 'CITA_FECHA', 'para aprobar hace falta una hora futura');
select throws_ok($$ select public.respond_appointment(current_setting('t25.a2')::uuid, false, 'ab', null) $$,
  'P0001', 'CITA_MENSAJE', 'la respuesta tiene de 3 a 1000 caracteres');
select lives_ok($$ select public.respond_appointment(current_setting('t25.a2')::uuid, false, 'Lo siento, no tengo agenda ese día.', null) $$,
  'la psicóloga rechaza con una respuesta');
select is(public.pending_appointments_count(), 0, 'no quedan pendientes para la psicóloga');
select pg_temp.as_super();

select pg_temp.as_user('00000000-0000-0000-0000-000000002511');
select throws_ok($$ select public.respond_appointment(current_setting('t25.a3')::uuid, true, 'Te espero en la tarde.', now() + interval '3 days') $$,
  'P0001', 'NO_PERMITIDO', 'la paciente no responde solicitudes');
select pg_temp.as_super();
select is((select status from public.appointments where id = current_setting('t25.a2')::uuid), 'rechazada',
  'la cita rechazada queda rechazada');

-- ============ Chat ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002511');
select lives_ok($$ select public.send_appointment_message(current_setting('t25.a1')::uuid, '¿Qué debo llevar a la cita?') $$,
  'la paciente escribe en la cita aprobada');
select throws_ok($$ select public.send_appointment_message(current_setting('t25.a1')::uuid, '') $$,
  'P0001', 'CITA_MENSAJE', 'el mensaje no puede estar vacío');
select throws_ok($$ select public.send_appointment_message(current_setting('t25.a1')::uuid, repeat('x', 1001)) $$,
  'P0001', 'CITA_MENSAJE', 'el mensaje tiene como máximo 1000 caracteres');
select throws_ok($$ select public.send_appointment_message(current_setting('t25.a2')::uuid, 'Hola, ¿sigue en pie?') $$,
  'P0001', 'CHAT_CERRADO', 'una cita rechazada tiene el chat cerrado');
select throws_ok($$ select public.list_appointment_messages(current_setting('t25.a4')::uuid) $$,
  'P0001', 'NO_PERMITIDO', 'la paciente no lee la cita que no es suya');
select pg_temp.as_super();

select pg_temp.as_user('00000000-0000-0000-0000-000000002531');
select lives_ok($$ select public.send_appointment_message(current_setting('t25.a1')::uuid, 'Llega cinco minutos antes, por favor.') $$,
  'la psicóloga responde en el chat');
select pg_temp.as_super();

select pg_temp.as_user('00000000-0000-0000-0000-000000002512');
select throws_ok($$ select public.send_appointment_message(current_setting('t25.a1')::uuid, 'Hola, soy otra persona.') $$,
  'P0001', 'NO_PERMITIDO', 'un tercero no escribe en el chat');
select throws_ok($$ select public.list_appointment_messages(current_setting('t25.a1')::uuid) $$,
  'P0001', 'NO_PERMITIDO', 'un tercero no lee el chat');
select is((select count(*)::int from public.appointments), 0, 'un tercero no ve las citas');
select is((select count(*)::int from public.appointment_messages), 0, 'un tercero no ve los mensajes');
select throws_ok($$ select public.get_appointment(current_setting('t25.a1')::uuid) $$,
  'P0001', 'NO_PERMITIDO', 'un tercero no ve la cita');
select pg_temp.as_super();

select pg_temp.as_user('00000000-0000-0000-0000-000000002500');
select is((select count(*)::int from public.appointments), 0, 'la administración no lee las citas');
select is((select count(*)::int from public.appointment_messages), 0, 'la administración no lee los chats');
select pg_temp.as_super();

-- Nadie escribe directo.
select pg_temp.as_user('00000000-0000-0000-0000-000000002511');
select throws_ok($$ insert into public.appointments (patient_id, professional_id, kind, preferred_date, slot, mode)
  values (auth.uid(), '00000000-0000-0000-0000-000000002531', 'psicologia', pg_temp.hoy() + 1, 'manana', 'online') $$,
  '42501', 'permission denied for table appointments', 'nadie inserta una cita directo');
select throws_ok($$ insert into public.appointment_messages (appointment_id, sender_id, body)
  values (current_setting('t25.a1')::uuid, auth.uid(), 'Mensaje directo') $$,
  '42501', 'permission denied for table appointment_messages', 'nadie inserta un mensaje directo');
select pg_temp.as_super();

-- Lista de la paciente y vista de la cita.
select pg_temp.as_user('00000000-0000-0000-0000-000000002511');
select is(json_array_length(public.list_my_appointments()), 3, 'la paciente ve sus tres citas');
select is((public.list_my_appointments()->0->>'status'), 'pendiente',
  'la lista pone primero las pendientes');
select is((public.get_appointment(current_setting('t25.a1')::uuid)->>'other_name'), 'Psicóloga Prueba 25',
  'la cita muestra a la psicóloga como el otro participante');
select is((public.get_appointment(current_setting('t25.a1')::uuid)->>'my_role'), 'paciente',
  'la cita dice que soy la paciente');
select pg_temp.as_super();

-- ============ Cancelar ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002512');
select throws_ok($$ select public.cancel_appointment(current_setting('t25.a1')::uuid, 'No puedo asistir') $$,
  'P0001', 'NO_PERMITIDO', 'un tercero no cancela la cita');
select pg_temp.as_super();

select pg_temp.as_user('00000000-0000-0000-0000-000000002511');
select throws_ok($$ select public.cancel_appointment(current_setting('t25.a1')::uuid, 'ab') $$,
  'P0001', 'CITA_MENSAJE', 'cancelar pide un mensaje de 3 a 1000 caracteres');
select lives_ok($$ select public.cancel_appointment(current_setting('t25.a1')::uuid, 'Necesito reprogramar la cita.') $$,
  'la paciente cancela la cita aprobada que todavía no pasó');
select throws_ok($$ select public.cancel_appointment(current_setting('t25.a1')::uuid, 'Necesito reprogramar la cita.') $$,
  'P0001', 'ESTADO_INVALIDO', 'una cita cancelada no se vuelve a cancelar');
select throws_ok($$ select public.send_appointment_message(current_setting('t25.a1')::uuid, 'Hola de nuevo') $$,
  'P0001', 'CHAT_CERRADO', 'una cita cancelada tiene el chat cerrado');
select pg_temp.as_super();
select is((select status from public.appointments where id = current_setting('t25.a1')::uuid), 'cancelada',
  'la cita queda cancelada');
select is((select cancelled_by from public.appointments where id = current_setting('t25.a1')::uuid),
  '00000000-0000-0000-0000-000000002511'::uuid, 'la cita guarda quién la canceló');
select is((select count(*)::int from public.appointment_messages
            where appointment_id = current_setting('t25.a1')::uuid and event = 'cancelada'), 1,
  'la cancelación queda en el chat');

-- ============ Avisos sin duplicar ============
select is((select count(*)::int from public.notifications
            where user_id = '00000000-0000-0000-0000-000000002531' and kind = 'cita' and read_at is null
              and link = '/citas/' || current_setting('t25.a1')), 1,
  'la psicóloga tiene un solo aviso sin leer por la cita (sin duplicados)');
select is((select count(*)::int from public.notifications
            where user_id = '00000000-0000-0000-0000-000000002511' and kind = 'cita' and read_at is null
              and link = '/citas/' || current_setting('t25.a1')), 1,
  'la paciente tiene un solo aviso sin leer por la cita (sin duplicados)');

-- ============ Conteos y listas ============
select is((select count(*)::int from public.appointment_messages
            where appointment_id = current_setting('t25.a1')::uuid), 5,
  'la cita 1 tiene solicitud, aprobación, dos mensajes del chat y la cancelación');

select pg_temp.as_user('00000000-0000-0000-0000-000000002531');
select is(json_array_length(public.list_my_appointments()), 4, 'la psicóloga ve sus citas como profesional');
select is((public.list_my_appointments()->0->>'my_role'), 'profesional', 'la lista marca mi rol como profesional');
select pg_temp.as_super();

select pg_temp.as_user('00000000-0000-0000-0000-000000002514');
select is((public.get_appointment(current_setting('t25.a4')::uuid)->>'status'), 'aprobada',
  'la paciente d ve su cita aprobada');
select pg_temp.as_super();

-- ============ Límite de solicitudes y citas de nutrición ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002511');
select is(json_array_length(public.list_my_appointments()), 3, 'la paciente a tiene tres citas en total');
select pg_temp.as_super();
select pg_temp.as_user('00000000-0000-0000-0000-000000002514');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000002521', 'nutricion', pg_temp.hoy() + 6, 'manana', 'online', 'Quisiera revisar mi plan de comidas.') $$,
  'P0001', 'PROFESIONAL_NO_VALIDO', 'sin nutricionista asignado no se pide cita de nutrición');
select pg_temp.as_super();

select finish();
rollback;
