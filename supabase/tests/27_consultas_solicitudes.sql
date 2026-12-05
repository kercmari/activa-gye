-- Pruebas de la migración 31 (ronda 22, XM1): planes por consultas, recetas sin límite y solicitud de nutricionista con chat.
-- Usuarios: a27 = admin; pa = paciente Avanzado (2 consultas); pb = paciente sin consultas; pc = sin suscripción;
-- pt = tercero con suscripción; px, pw = pacientes que llenan el cupo de nb; py = paciente con nutricionista na;
-- pn = paciente que compra el Plan básico; na = nutricionista con cupo; nb = nutricionista sin cupo; nc = nutricionista con cupo;
-- sp = psicóloga aprobada.
begin;
select plan(86);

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
update public.app_settings set phase1 = true, phase2 = true, phase3 = true, patient_limit = 1000,
                               free_patient_limit = 2 where id = 1;

insert into auth.users (id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000002700', 'authenticated', 'authenticated', 'a27@test.local', '{"full_name":"Admin 27","birth_date":"1980-01-01"}'),
  ('00000000-0000-0000-0000-000000002711', 'authenticated', 'authenticated', 'pa27@test.local', '{"full_name":"Paciente a27","birth_date":"1990-05-10"}'),
  ('00000000-0000-0000-0000-000000002712', 'authenticated', 'authenticated', 'pb27@test.local', '{"full_name":"Paciente b27","birth_date":"1991-06-11"}'),
  ('00000000-0000-0000-0000-000000002713', 'authenticated', 'authenticated', 'pc27@test.local', '{"full_name":"Paciente c27","birth_date":"1992-07-12"}'),
  ('00000000-0000-0000-0000-000000002714', 'authenticated', 'authenticated', 'pt27@test.local', '{"full_name":"Tercera 27","birth_date":"1993-08-13"}'),
  ('00000000-0000-0000-0000-000000002715', 'authenticated', 'authenticated', 'px27@test.local', '{"full_name":"Paciente x27","birth_date":"1994-09-14"}'),
  ('00000000-0000-0000-0000-000000002716', 'authenticated', 'authenticated', 'pw27@test.local', '{"full_name":"Paciente w27","birth_date":"1995-10-15"}'),
  ('00000000-0000-0000-0000-000000002717', 'authenticated', 'authenticated', 'py27@test.local', '{"full_name":"Paciente y27","birth_date":"1996-11-16"}'),
  ('00000000-0000-0000-0000-000000002718', 'authenticated', 'authenticated', 'pn27@test.local', '{"full_name":"Paciente n27","birth_date":"1997-12-17"}'),
  ('00000000-0000-0000-0000-000000002721', 'authenticated', 'authenticated', 'na27@test.local', '{"full_name":"Nutri a27","birth_date":"1985-03-03"}'),
  ('00000000-0000-0000-0000-000000002722', 'authenticated', 'authenticated', 'nb27@test.local', '{"full_name":"Nutri b27","birth_date":"1986-04-04"}'),
  ('00000000-0000-0000-0000-000000002723', 'authenticated', 'authenticated', 'nc27@test.local', '{"full_name":"Nutri c27","birth_date":"1987-05-05"}'),
  ('00000000-0000-0000-0000-000000002731', 'authenticated', 'authenticated', 'sp27@test.local', '{"full_name":"Psicóloga 27","birth_date":"1984-02-02"}');

update public.profiles set role = 'admin', manages_phases = true where id = '00000000-0000-0000-0000-000000002700';
update public.profiles set role = 'nutricionista', specialty = 'Nutrición deportiva', years_experience = 5
 where id in ('00000000-0000-0000-0000-000000002721', '00000000-0000-0000-0000-000000002722', '00000000-0000-0000-0000-000000002723');
update public.profiles set role = 'psicologo', specialty = 'Psicología clínica', years_experience = 8
 where id = '00000000-0000-0000-0000-000000002731';

-- Suscripciones: pa (Avanzado, 2 consultas), pb (Básico, 0), pt (Básico, 2), py (Avanzado, sin recetas).
insert into public.patient_subscriptions (patient_id, plan_id, status, current_period_end, recipes_left, consults_left)
select v.pid, (select id from public.subscription_plans where name = v.plan), 'activa', now() + interval '30 days', v.recetas, v.consultas
  from (values
    ('00000000-0000-0000-0000-000000002711'::uuid, 'Plan avanzado', 0, 2),
    ('00000000-0000-0000-0000-000000002712'::uuid, 'Plan básico', 0, 0),
    ('00000000-0000-0000-0000-000000002714'::uuid, 'Plan básico', 0, 2),
    ('00000000-0000-0000-0000-000000002717'::uuid, 'Plan avanzado', 0, 4)) as v(pid, plan, recetas, consultas);

-- Nutricionista a: una paciente (py). Nutricionista b: llena (px, pw). Nutricionista c: con cupo.
insert into public.care_requests (patient_id, nutritionist_id, status, accepted_at) values
  ('00000000-0000-0000-0000-000000002717', '00000000-0000-0000-0000-000000002721', 'aceptada', now()),
  ('00000000-0000-0000-0000-000000002715', '00000000-0000-0000-0000-000000002722', 'aceptada', now()),
  ('00000000-0000-0000-0000-000000002716', '00000000-0000-0000-0000-000000002722', 'aceptada', now());

-- ============ 1. Planes por consultas ============
select is((select consult_quota from public.subscription_plans where name = 'Plan básico'), 2,
  'el Plan básico trae 2 consultas al mes');
select is((select consult_quota from public.subscription_plans where name = 'Plan avanzado'), 4,
  'el Plan avanzado trae 4 consultas al mes');
select ok((select 'Seguimiento semanal' = any(features) from public.subscription_plans where name = 'Plan avanzado'),
  'el Plan avanzado lista el seguimiento semanal');

-- ============ 2. Aprobar la suscripción: consultas = saldo anterior + cuota ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002718');
select lives_ok($$ select public.choose_patient_plan(
                    (select id from public.subscription_plans where name = 'Plan básico'), null) $$,
  'la paciente n compra el Plan básico');
select pg_temp.as_super();
select set_config('t.inv27n', (select id::text from public.invoices
  where payer_id = '00000000-0000-0000-0000-000000002718' and kind = 'suscripcion_paciente' and status = 'pendiente'), true);
select pg_temp.as_user('00000000-0000-0000-0000-000000002700');
select lives_ok($$ select public.mark_invoice_paid(current_setting('t.inv27n')::uuid) $$,
  'la administradora aprueba la suscripción');
select pg_temp.as_super();
select is((select (public.patient_consult_balance() is null)), true,
  'como superusuario no hay saldo de consultas (sin sesión)');
select pg_temp.as_user('00000000-0000-0000-0000-000000002718');
select is((select (public.patient_consult_balance()->>'left')::int), 2,
  'al aprobar, la paciente recibe las 2 consultas del plan');
select is((select (public.patient_consult_balance()->>'quota')::int), 2,
  'el saldo de consultas muestra la cuota del plan');
select pg_temp.as_super();

-- ============ 3. Consultas con cita (psicóloga sp) ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002711');
select is((select (public.patient_consult_balance()->>'left')::int), 2, 'la paciente a empieza con 2 consultas');
select set_config('t.c1', (public.request_appointment('00000000-0000-0000-0000-000000002731', 'psicologia',
  pg_temp.hoy() + 3, 'manana', 'online', 'Quiero hablar de ansiedad antes de exámenes')).id::text, true);
select is((select (public.patient_consult_balance()->>'left')::int), 1, 'pedir una cita descuenta una consulta');
select pg_temp.as_super();
select is((select consults_left from public.patient_subscriptions where patient_id = '00000000-0000-0000-0000-000000002711' and status = 'activa'), 1,
  'la consulta se descuenta de la suscripción de la paciente');
select is((select subscription_id from public.appointments where id = current_setting('t.c1')::uuid),
  (select id from public.patient_subscriptions where patient_id = '00000000-0000-0000-0000-000000002711' and status = 'activa'),
  'la cita guarda la suscripción de la que salió la consulta');

select pg_temp.as_user('00000000-0000-0000-0000-000000002731');
select lives_ok($$ select public.respond_appointment(current_setting('t.c1')::uuid, false, 'Ese día no tengo horario') $$,
  'la psicóloga rechaza la cita');
select pg_temp.as_user('00000000-0000-0000-0000-000000002711');
select is((select (public.patient_consult_balance()->>'left')::int), 2, 'rechazar devuelve la consulta');

select set_config('t.c2', (public.request_appointment('00000000-0000-0000-0000-000000002731', 'psicologia',
  pg_temp.hoy() + 4, 'tarde', 'online', 'Quiero un plan para dormir mejor')).id::text, true);
select lives_ok($$ select public.cancel_appointment(current_setting('t.c2')::uuid, 'Ya no la necesito') $$,
  'la paciente cancela su cita pendiente');
select is((select (public.patient_consult_balance()->>'left')::int), 2, 'cancelar devuelve la consulta');

select set_config('t.c3', (public.request_appointment('00000000-0000-0000-0000-000000002731', 'psicologia',
  pg_temp.hoy() + 5, 'manana', 'presencial', 'Primera consulta de seguimiento')).id::text, true);
select is((select (public.patient_consult_balance()->>'left')::int), 1, 'la cita 3 deja 1 consulta');
select pg_temp.as_super();

-- Aprobación automática: la consulta se descuenta igual.
select pg_temp.as_user('00000000-0000-0000-0000-000000002731');
select lives_ok($$ select public.set_my_auto_approval(true, 'Respuesta automática de prueba') $$,
  'la psicóloga activa su aprobación automática');
select pg_temp.as_user('00000000-0000-0000-0000-000000002711');
select set_config('t.c4', (public.request_appointment('00000000-0000-0000-0000-000000002731', 'psicologia',
  pg_temp.hoy() + 6, 'manana', 'online', 'Cita con aprobación automática')).id::text, true);
select is((select status from public.appointments where id = current_setting('t.c4')::uuid), 'aprobada',
  'con aprobación automática la cita queda aprobada');
select is((select (public.patient_consult_balance()->>'left')::int), 0,
  'la cita automática también descuenta la consulta');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000002731', 'psicologia',
  (now() at time zone 'America/Guayaquil')::date + 7, 'tarde', 'online', 'Sin consultas') $$,
  'P0001', 'SIN_CONSULTAS', 'sin consultas no se pide cita, ni con aprobación automática');
select pg_temp.as_super();

select pg_temp.as_user('00000000-0000-0000-0000-000000002712');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000002731', 'psicologia',
  (now() at time zone 'America/Guayaquil')::date + 7, 'tarde', 'online', 'Sin consultas') $$,
  'P0001', 'SIN_CONSULTAS', 'la paciente b con 0 consultas no pide cita');
select pg_temp.as_user('00000000-0000-0000-0000-000000002713');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000002731', 'psicologia',
  (now() at time zone 'America/Guayaquil')::date + 7, 'tarde', 'online', 'Sin suscripción') $$,
  'P0001', 'SIN_SUSCRIPCION', 'sin suscripción no se pide cita');
select pg_temp.as_super();

-- Rechazar una cita pendiente devuelve la consulta; cancelar una aprobada también.
select pg_temp.as_user('00000000-0000-0000-0000-000000002731');
select lives_ok($$ select public.respond_appointment(current_setting('t.c3')::uuid, false, 'Lo siento, no puedo ese día') $$,
  'la psicóloga rechaza la cita 3');
select pg_temp.as_user('00000000-0000-0000-0000-000000002711');
select is((select (public.patient_consult_balance()->>'left')::int), 1, 'la cita rechazada devuelve la consulta');
select lives_ok($$ select public.cancel_appointment(current_setting('t.c4')::uuid, 'Me surgió otro compromiso') $$,
  'la paciente cancela la cita aprobada');
select is((select (public.patient_consult_balance()->>'left')::int), 2, 'cancelar una cita aprobada devuelve la consulta');
select pg_temp.as_super();
select pg_temp.as_user('00000000-0000-0000-0000-000000002731');
select lives_ok($$ select public.set_my_auto_approval(false, null) $$, 'la psicóloga apaga la aprobación automática');
select pg_temp.as_super();

-- ============ 4. Recetas sin límite ============
insert into public.prescriptions (id, patient_id, nutritionist_id, kind, title) values
  ('00000000-0000-4000-8000-000000002790', '00000000-0000-0000-0000-000000002717', '00000000-0000-0000-0000-000000002721', 'dieta', 'Receta sin tope');
select pg_temp.as_user('00000000-0000-0000-0000-000000002721');
select lives_ok($$ select public.deliver_prescription('00000000-0000-4000-8000-000000002790') $$,
  'la nutricionista entrega una receta sin saldo de recetas');
select pg_temp.as_super();
select is((select status from public.prescriptions where id = '00000000-0000-4000-8000-000000002790'), 'entregada',
  'la receta queda entregada');
select is((select counts_against_patient from public.prescriptions where id = '00000000-0000-4000-8000-000000002790'), false,
  'la receta no cuenta contra el paciente');

-- ============ 5. Vitrina de nutricionistas ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002711');
select ok((select count(*) = 3 from json_array_elements(public.list_nutritionists()) e
            where e->>'id' in ('00000000-0000-0000-0000-000000002721', '00000000-0000-0000-0000-000000002722',
                               '00000000-0000-0000-0000-000000002723')),
  'la vitrina lista a los tres nutricionistas aprobados');
select is((select (public.list_nutritionists()::text like '%@test.local%')), false,
  'la vitrina no devuelve correos');
select is((select (e->>'has_room')::boolean from json_array_elements(public.list_nutritionists()) e
            where e->>'id' = '00000000-0000-0000-0000-000000002722'), false,
  'nutricionista b sin cupo: has_room es false');
select is((select (e->>'has_room')::boolean from json_array_elements(public.list_nutritionists()) e
            where e->>'id' = '00000000-0000-0000-0000-000000002721'), true,
  'nutricionista a con cupo: has_room es true');
select is((select has_function_privilege('anon', 'public.list_nutritionists()', 'execute')), false,
  'anon no ejecuta la vitrina');

-- ============ 6. Pedir nutricionista con mensaje ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002713');
select throws_ok($$ select public.request_nutritionist('00000000-0000-0000-0000-000000002721', 'Quiero bajar de peso') $$,
  'P0001', 'SIN_SUSCRIPCION', 'sin suscripción no se pide nutricionista');
select pg_temp.as_user('00000000-0000-0000-0000-000000002711');
select throws_ok($$ select public.request_nutritionist('00000000-0000-0000-0000-000000002721', 'corto') $$,
  'P0001', 'SOLICITUD_MENSAJE', 'el mensaje de la solicitud tiene de 10 a 1000 caracteres');
select throws_ok($$ select public.request_nutritionist('00000000-0000-0000-0000-000000002731', 'Quiero bajar de peso') $$,
  'P0001', 'PROFESIONAL_NO_VALIDO', 'solo se pide a un nutricionista aprobado');
select throws_ok($$ select public.request_nutritionist('00000000-0000-0000-0000-000000002722', 'Quiero bajar de peso') $$,
  'P0001', 'NUTRI_SIN_CUPO', 'un nutricionista sin cupo no recibe solicitudes (y no se crea la solicitud)');
select pg_temp.as_user('00000000-0000-0000-0000-000000002717');
select throws_ok($$ select public.request_nutritionist('00000000-0000-0000-0000-000000002723', 'Quiero bajar de peso') $$,
  'P0001', 'NUTRI_YA_ASIGNADO', 'con nutricionista ya asignado no se pide otro');
select pg_temp.as_user('00000000-0000-0000-0000-000000002711');
select set_config('t.r1', (public.request_nutritionist('00000000-0000-0000-0000-000000002723',
  'Quiero bajar de peso sin perder músculo'))::text, true);
select is((select nutritionist_id from public.care_requests where id = current_setting('t.r1')::uuid),
  '00000000-0000-0000-0000-000000002723'::uuid, 'la solicitud nueva va dirigida a la nutricionista elegida');
select set_config('t.r1b', (public.request_nutritionist('00000000-0000-0000-0000-000000002721',
  'Mejor con la nutricionista a: tengo diabetes tipo 2'))::text, true);
select is(current_setting('t.r1b'), current_setting('t.r1'), 'pedir a otro actualiza la solicitud abierta (mismo id)');
select is((select nutritionist_id from public.care_requests where id = current_setting('t.r1')::uuid),
  '00000000-0000-0000-0000-000000002721'::uuid, 'la solicitud abierta ahora va dirigida a la nutricionista a');
select pg_temp.as_super();
select is((select count(*)::int from public.care_requests where patient_id = '00000000-0000-0000-0000-000000002711' and status = 'abierta'), 1,
  'la paciente sigue con una sola solicitud abierta');
select is((select count(*)::int from public.care_request_messages where care_request_id = current_setting('t.r1')::uuid), 2,
  'cada pedido deja su primer mensaje del hilo');

-- Bolsa: una solicitud sin dirigir (de la paciente pt) y la dirigida. Solo la ven quien corresponde.
insert into public.care_requests (patient_id, status, message) values
  ('00000000-0000-0000-0000-000000002714', 'abierta', 'Solicitud de la bolsa, sin dirigir');

select pg_temp.as_user('00000000-0000-0000-0000-000000002722');
select is((select count(*)::int from public.list_open_care_requests() where id = current_setting('t.r1')::uuid), 0,
  'otra nutricionista no ve la solicitud dirigida a la nutricionista a en la bolsa');
select is((select count(*)::int from public.list_open_care_requests() where patient_id = '00000000-0000-0000-0000-000000002714' and directed = false), 1,
  'la bolsa sin dirigir sigue visible para las nutricionistas');
select is((select count(*)::int from public.care_requests where id = current_setting('t.r1')::uuid), 0,
  'otra nutricionista no lee la solicitud dirigida');
select pg_temp.as_user('00000000-0000-0000-0000-000000002721');
select is((select count(*)::int from public.list_open_care_requests() where id = current_setting('t.r1')::uuid), 1,
  'la nutricionista dirigida ve la solicitud');
select is((select directed from public.list_open_care_requests() where id = current_setting('t.r1')::uuid), true,
  'la solicitud dirigida viene marcada como dirigida');
select pg_temp.as_user('00000000-0000-0000-0000-000000002722');
select throws_ok($$ select public.accept_care_request(current_setting('t.r1')::uuid) $$,
  'P0001', 'NO_PERMITIDO', 'accept_care_request de una dirigida: solo su nutricionista');
select pg_temp.as_user('00000000-0000-0000-0000-000000002721');
select lives_ok($$ select public.respond_care_request(current_setting('t.r1')::uuid, true, 'Te acepto, empecemos esta semana') $$,
  'la nutricionista dirigida acepta con un mensaje');
select pg_temp.as_super();
select is((select status from public.care_requests where id = current_setting('t.r1')::uuid), 'aceptada',
  'la solicitud queda aceptada');
select is((select count(*)::int from public.care_request_messages where care_request_id = current_setting('t.r1')::uuid and event = 'aceptada'), 1,
  'el mensaje de aceptación lleva el evento aceptada');

-- ============ 7. Hilo: participantes, admin, terceros y chat cerrado ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002722');
select throws_ok($$ select public.get_care_thread(current_setting('t.r1')::uuid) $$,
  'P0001', 'NO_PERMITIDO', 'otra nutricionista no abre el hilo');
select throws_ok($$ select public.list_care_messages(current_setting('t.r1')::uuid) $$,
  'P0001', 'NO_PERMITIDO', 'otra nutricionista no lee los mensajes');
select pg_temp.as_user('00000000-0000-0000-0000-000000002714');
select throws_ok($$ select public.get_care_thread(current_setting('t.r1')::uuid) $$,
  'P0001', 'NO_PERMITIDO', 'un tercero no abre el hilo');
select pg_temp.as_user('00000000-0000-0000-0000-000000002711');
select is((select (public.get_care_thread(current_setting('t.r1')::uuid)->>'can_write')::boolean), true,
  'la paciente puede escribir mientras la solicitud está aceptada');
select is((select (public.get_care_thread(current_setting('t.r1')::uuid)->'nutritionist'->>'id')),
  '00000000-0000-0000-0000-000000002721', 'el hilo dice quién es el nutricionista');
select lives_ok($$ select public.send_care_message(current_setting('t.r1')::uuid, 'Gracias, espero tu plan') $$,
  'la paciente escribe en el hilo');
select pg_temp.as_user('00000000-0000-0000-0000-000000002700');
select lives_ok($$ select public.send_care_message(current_setting('t.r1')::uuid, 'La administración revisa tu caso') $$,
  'la administración escribe en el hilo');
select is((select e->>'sender_name' from json_array_elements(public.list_care_messages(current_setting('t.r1')::uuid)) e
            where e->>'body' = 'La administración revisa tu caso'), 'Administración VITGO',
  'la administración aparece como Administración VITGO');
select is((select count(*)::int from public.appointment_messages), 0,
  'la administración no lee los chats de citas');
select pg_temp.as_user('00000000-0000-0000-0000-000000002721');
select is((select (public.get_care_thread(current_setting('t.r1')::uuid)->>'can_respond')::boolean), false,
  'con la solicitud ya aceptada, ya no hay respuesta pendiente');

-- Avisos sin duplicar: la nutricionista a tiene un solo aviso sin leer de esta solicitud.
select pg_temp.as_super();
select is((select count(*)::int from public.notifications
            where user_id = '00000000-0000-0000-0000-000000002721' and kind = 'solicitud' and read_at is null
              and link = '/solicitudes/' || current_setting('t.r1')),
  1, 'los avisos de la misma solicitud no se duplican');

-- ============ 8. Rechazo y chat cerrado ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002714');
select set_config('t.r2', (public.request_nutritionist('00000000-0000-0000-0000-000000002723',
  'Quiero un plan para mi presión, mañana empiezo'))::text, true);
select pg_temp.as_user('00000000-0000-0000-0000-000000002723');
select lives_ok($$ select public.respond_care_request(current_setting('t.r2')::uuid, false, 'No tengo cupo ahora mismo') $$,
  'la nutricionista c rechaza la solicitud con un mensaje');
select pg_temp.as_user('00000000-0000-0000-0000-000000002714');
select throws_ok($$ select public.send_care_message(current_setting('t.r2')::uuid, 'Hola, sigo aquí') $$,
  'P0001', 'CHAT_CERRADO', 'con la solicitud cancelada el chat está cerrado');
select is((select (public.get_care_thread(current_setting('t.r2')::uuid)->>'can_write')::boolean), false,
  'el hilo cerrado no deja escribir');
select is((select status from public.care_requests where id = current_setting('t.r2')::uuid), 'cancelada',
  'rechazar deja la solicitud cancelada');

-- ============ 9. Mis solicitudes y admin ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002711');
select is((select count(*)::int from json_array_elements(public.list_my_threads()) e
            where e->>'type' = 'solicitud' and e->>'id' = current_setting('t.r1')),
  1, 'list_my_threads muestra la solicitud de la paciente');
select ok((select count(*) > 0 from json_array_elements(public.list_my_threads()) e where e->>'type' = 'cita'),
  'list_my_threads también muestra sus citas (fase 3)');
select is((select e->>'link' from json_array_elements(public.list_my_threads()) e
            where e->>'type' = 'solicitud' and e->>'id' = current_setting('t.r1')), '/solicitudes/' || current_setting('t.r1'),
  'la solicitud enlaza a /solicitudes/<id>');
select is((select json_array_length(public.list_my_threads())) >= 2, true,
  'la lista de la paciente trae solicitud y citas');
select pg_temp.as_user('00000000-0000-0000-0000-000000002721');
select is((select json_array_length(public.list_my_threads())), 0,
  'una nutricionista no tiene hilos de paciente');
select pg_temp.as_user('00000000-0000-0000-0000-000000002700');
select is((select count(*)::int from json_array_elements(public.admin_list_care_requests()) e
            where e->>'id' = current_setting('t.r1')), 1,
  'la administración ve las solicitudes dirigidas');
select pg_temp.as_user('00000000-0000-0000-0000-000000002711');
select throws_ok($$ select public.admin_list_care_requests() $$, 'P0001', 'NO_PERMITIDO',
  'la paciente no ve la lista de la administración');
select pg_temp.as_super();

-- ============ 10. Fase 2 apagada ============
update public.app_settings set phase2 = false where id = 1;
select pg_temp.as_user('00000000-0000-0000-0000-000000002711');
select is((select json_array_length(public.list_nutritionists())), 0, 'con la fase 2 apagada la vitrina queda vacía');
select throws_ok($$ select public.request_nutritionist('00000000-0000-0000-0000-000000002721', 'Quiero bajar de peso') $$,
  'P0001', 'FASE_NO_ACTIVA', 'con la fase 2 apagada no se pide nutricionista');
select is((select count(*)::int from json_array_elements(public.list_my_threads()) e where e->>'type' = 'solicitud'), 0,
  'con la fase 2 apagada no aparecen solicitudes en el menú');
select pg_temp.as_super();
update public.app_settings set phase2 = true where id = 1;

-- ============ 11. anon no tiene nada nuevo ============
select is((select has_function_privilege('anon', 'public.request_nutritionist(uuid,text)', 'execute')), false,
  'anon no pide nutricionista');
select is((select has_function_privilege('anon', 'public.list_my_threads()', 'execute')), false,
  'anon no lee los hilos');
select is((select has_function_privilege('anon', 'public.patient_consult_balance()', 'execute')), false,
  'anon no lee el saldo de consultas');
select is((select has_function_privilege('anon', 'public.respond_care_request(uuid,boolean,text)', 'execute')), false,
  'anon no responde solicitudes');
select is((select has_table_privilege('anon', 'public.care_request_messages', 'select')), false,
  'anon no lee los mensajes de las solicitudes');
select is((select has_table_privilege('authenticated', 'public.care_request_messages', 'insert')), false,
  'nadie escribe directo en los mensajes de la solicitud');

select * from finish();
rollback;
