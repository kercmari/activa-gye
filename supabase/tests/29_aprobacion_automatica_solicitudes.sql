-- Pruebas de la migración 33 (ronda 22e): la aprobación automática también para las solicitudes de nutricionista.
-- Usuarios: pa, pb, pc, pd, pe, pf, pg, ph = pacientes con suscripción (pb se usa para llenar el cupo de nb);
-- na = nutricionista con aprobación automática; nb = nutricionista con cupo 2 (uno ya aceptado) y aprobación automática;
-- nc = nutricionista con aprobación automática sin respuesta guardada.
begin;
select plan(30);

create or replace function pg_temp.as_user(uid uuid) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
end $$;

create or replace function pg_temp.as_db() returns void
language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claims', '', true);
end $$;

update public.app_settings set phase1 = true, phase2 = true, patient_limit = 1000, free_patient_limit = 2 where id = 1;

insert into auth.users (id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000002911', 'authenticated', 'authenticated', 'pa29@test.local', '{"full_name":"Paciente a29","birth_date":"1990-05-10"}'),
  ('00000000-0000-0000-0000-000000002912', 'authenticated', 'authenticated', 'pb29@test.local', '{"full_name":"Paciente b29","birth_date":"1991-06-11"}'),
  ('00000000-0000-0000-0000-000000002913', 'authenticated', 'authenticated', 'pc29@test.local', '{"full_name":"Paciente c29","birth_date":"1992-07-12"}'),
  ('00000000-0000-0000-0000-000000002914', 'authenticated', 'authenticated', 'pd29@test.local', '{"full_name":"Paciente d29","birth_date":"1993-08-13"}'),
  ('00000000-0000-0000-0000-000000002915', 'authenticated', 'authenticated', 'pe29@test.local', '{"full_name":"Paciente e29","birth_date":"1994-09-14"}'),
  ('00000000-0000-0000-0000-000000002916', 'authenticated', 'authenticated', 'pf29@test.local', '{"full_name":"Paciente f29","birth_date":"1995-10-15"}'),
  ('00000000-0000-0000-0000-000000002917', 'authenticated', 'authenticated', 'pg29@test.local', '{"full_name":"Paciente g29","birth_date":"1996-11-16"}'),
  ('00000000-0000-0000-0000-000000002918', 'authenticated', 'authenticated', 'ph29@test.local', '{"full_name":"Paciente h29","birth_date":"1997-12-17"}'),
  ('00000000-0000-0000-0000-000000002921', 'authenticated', 'authenticated', 'na29@test.local', '{"full_name":"Nutri a29","birth_date":"1985-03-03"}'),
  ('00000000-0000-0000-0000-000000002922', 'authenticated', 'authenticated', 'nb29@test.local', '{"full_name":"Nutri b29","birth_date":"1986-04-04"}'),
  ('00000000-0000-0000-0000-000000002923', 'authenticated', 'authenticated', 'nc29@test.local', '{"full_name":"Nutri c29","birth_date":"1987-05-05"}');

update public.profiles set role = 'nutricionista'
 where id in ('00000000-0000-0000-0000-000000002921', '00000000-0000-0000-0000-000000002922', '00000000-0000-0000-0000-000000002923');

-- Todas las pacientes con suscripción vigente (pedir a un nutricionista la exige).
insert into public.patient_subscriptions (patient_id, plan_id, status, current_period_end, recipes_left, consults_left)
select v.pid, (select id from public.subscription_plans where name = 'Plan básico'), 'activa', now() + interval '30 days', 0, 0
  from (values ('00000000-0000-0000-0000-000000002911'::uuid), ('00000000-0000-0000-0000-000000002912'::uuid),
               ('00000000-0000-0000-0000-000000002913'::uuid), ('00000000-0000-0000-0000-000000002914'::uuid),
               ('00000000-0000-0000-0000-000000002915'::uuid), ('00000000-0000-0000-0000-000000002916'::uuid),
               ('00000000-0000-0000-0000-000000002917'::uuid), ('00000000-0000-0000-0000-000000002918'::uuid)) as v(pid);

-- La nutricionista b tiene un paciente aceptado (cupo gratis = 2: le queda un lugar).
insert into public.care_requests (patient_id, nutritionist_id, status, message, accepted_at) values
  ('00000000-0000-0000-0000-000000002917', '00000000-0000-0000-0000-000000002922', 'aceptada',
   'Ya tengo un plan con ella', now());

-- ============ 1. Interruptor apagado por defecto ============
select has_column('public', 'care_request_messages', 'is_auto', 'los mensajes tienen la marca is_auto');
select is((select auto_approve from public.profiles where id = '00000000-0000-0000-0000-000000002921'), false,
  'la aprobación automática sigue apagada por defecto');

-- Con el interruptor apagado, la solicitud queda abierta.
select pg_temp.as_user('00000000-0000-0000-0000-000000002911');
select lives_ok($$ select public.request_nutritionist('00000000-0000-0000-0000-000000002921', 'Quiero bajar de peso con un plan claro') $$,
  'la paciente pide a la nutricionista a (apagada)');
select pg_temp.as_db();
select is((select status from public.care_requests where patient_id = '00000000-0000-0000-0000-000000002911'), 'abierta',
  'con el interruptor apagado la solicitud queda abierta');
select is((select count(*)::int from public.care_request_messages m
             join public.care_requests c on c.id = m.care_request_id
            where c.patient_id = '00000000-0000-0000-0000-000000002911' and m.is_auto), 0,
  'con el interruptor apagado no hay mensaje automático');

-- ============ 2. Encendido con respuesta: la solicitud queda aceptada ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002921');
select lives_ok($$ select public.set_my_auto_approval(true, 'Gracias, te respondo hoy mismo por aquí') $$,
  'la nutricionista a enciende la aprobación automática');
select pg_temp.as_user('00000000-0000-0000-0000-000000002912');
select lives_ok($$ select public.request_nutritionist('00000000-0000-0000-0000-000000002921', 'Quisiera un plan de alimentación para mi familia') $$,
  'otra paciente pide a la nutricionista a (encendida)');
select pg_temp.as_db();
select is((select status from public.care_requests where patient_id = '00000000-0000-0000-0000-000000002912'), 'aceptada',
  'encendida y con respuesta: la solicitud queda aceptada');
select is((select accepted_at is not null from public.care_requests where patient_id = '00000000-0000-0000-0000-000000002912'), true,
  'la solicitud aceptada tiene fecha de aceptación');
select is((select count(*)::int from public.care_request_messages m
             join public.care_requests c on c.id = m.care_request_id
            where c.patient_id = '00000000-0000-0000-0000-000000002912'), 2,
  'el hilo tiene el mensaje de la paciente y la respuesta automática');
select is((select m.event from public.care_request_messages m join public.care_requests c on c.id = m.care_request_id
            where c.patient_id = '00000000-0000-0000-0000-000000002912' and m.is_auto), 'aceptada',
  'el mensaje automático tiene el evento aceptada');
select is((select m.body from public.care_request_messages m join public.care_requests c on c.id = m.care_request_id
            where c.patient_id = '00000000-0000-0000-0000-000000002912' and m.is_auto), 'Gracias, te respondo hoy mismo por aquí',
  'el mensaje automático trae el texto de la respuesta guardada');
select ok((select m.created_at > p.created_at
             from public.care_request_messages m
             join public.care_request_messages p on p.care_request_id = m.care_request_id and p.event = 'solicitud'
             join public.care_requests c on c.id = m.care_request_id
            where c.patient_id = '00000000-0000-0000-0000-000000002912' and m.is_auto),
  'la respuesta automática queda después del mensaje de la paciente');
select is((select count(*)::int from public.notifications n
             where n.user_id = '00000000-0000-0000-0000-000000002912' and n.kind = 'solicitud_aceptada'), 1,
  'la paciente recibe un solo aviso de aceptación');

-- La paciente ve la marca en su hilo.
select pg_temp.as_user('00000000-0000-0000-0000-000000002912');
select is((select (public.list_care_messages(c.id)->1->>'is_auto')::boolean from public.care_requests c
            where c.patient_id = '00000000-0000-0000-0000-000000002912'), true,
  'list_care_messages trae is_auto en el mensaje automático');
select is((select (public.list_care_messages(c.id)->0->>'is_auto')::boolean from public.care_requests c
            where c.patient_id = '00000000-0000-0000-0000-000000002912'), false,
  'list_care_messages trae is_auto falso en el mensaje de la paciente');
select pg_temp.as_db();

-- ============ 3. Cupo: el último lugar sí, luego lleno ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002922');
select lives_ok($$ select public.set_my_auto_approval(true, 'Hola, con gusto te acompaño en tu plan') $$,
  'la nutricionista b enciende la aprobación automática');
select pg_temp.as_user('00000000-0000-0000-0000-000000002914');
select lives_ok($$ select public.request_nutritionist('00000000-0000-0000-0000-000000002922', 'Quiero orientación para mi alimentación diaria') $$,
  'una paciente pide a b (le queda un lugar)');
select pg_temp.as_db();
select is((select status from public.care_requests where patient_id = '00000000-0000-0000-0000-000000002914'), 'aceptada',
  'con un lugar libre se acepta automáticamente');
select pg_temp.as_user('00000000-0000-0000-0000-000000002915');
select throws_ok($$ select public.request_nutritionist('00000000-0000-0000-0000-000000002922', 'Quiero orientación para mi alimentación diaria') $$,
  'P0001', 'NUTRI_SIN_CUPO', 'con el cupo lleno no se supera el límite');
select pg_temp.as_db();
select is((select count(*)::int from public.care_requests c
            where c.nutritionist_id = '00000000-0000-0000-0000-000000002922' and c.status = 'aceptada'), 2,
  'la nutricionista b queda con dos aceptadas, no más');

-- Directo: con el cupo lleno, la función interna devuelve false y no cambia nada.
insert into public.care_requests (patient_id, nutritionist_id, status, message) values
  ('00000000-0000-0000-0000-000000002916', '00000000-0000-0000-0000-000000002922', 'abierta', 'Solicitud dirigida a b');
select is(public.auto_accept_care_request(
            (select id from public.care_requests where patient_id = '00000000-0000-0000-0000-000000002916'),
            '00000000-0000-0000-0000-000000002922'), false,
  'con el cupo lleno la aceptación automática devuelve false sin error');
select is((select status from public.care_requests where patient_id = '00000000-0000-0000-0000-000000002916'), 'abierta',
  'con el cupo lleno la solicitud sigue abierta');

-- ============ 4. Sin respuesta guardada: no se acepta ============
-- La RPC no deja encender sin respuesta (CITA_MENSAJE); este estado se arma directo, como en la base.
select pg_temp.as_db();
select set_config('activa.allow_psico_change', 'on', true);
update public.profiles set auto_approve = true, auto_reply = null where id = '00000000-0000-0000-0000-000000002923';
select set_config('activa.allow_psico_change', 'off', true);
select is((select auto_approve from public.profiles where id = '00000000-0000-0000-0000-000000002923'), true,
  'el interruptor de c queda encendido sin respuesta guardada');
select pg_temp.as_user('00000000-0000-0000-0000-000000002913');
select lives_ok($$ select public.request_nutritionist('00000000-0000-0000-0000-000000002923', 'Quiero orientación para bajar de peso') $$,
  'una paciente pide a c (encendida, sin respuesta)');
select pg_temp.as_db();
select is((select status from public.care_requests where patient_id = '00000000-0000-0000-0000-000000002913'), 'abierta',
  'sin respuesta guardada la solicitud queda abierta');

-- ============ 5. Solo acepta el de la solicitud: el de otra nutricionista no afecta ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002918');
select lives_ok($$ select public.request_nutritionist('00000000-0000-0000-0000-000000002921', 'Quiero un plan de alimentación sencillo') $$,
  'otra paciente pide a a (encendida con respuesta)');
select pg_temp.as_db();
select is((select status from public.care_requests where patient_id = '00000000-0000-0000-0000-000000002918'), 'aceptada',
  'la nutricionista a acepta solo las suyas');

-- ============ 6. Permisos ============
select is(has_function_privilege('authenticated', 'public.auto_accept_care_request(uuid, uuid)', 'execute'), false,
  'authenticated no puede ejecutar auto_accept_care_request');
select is(has_function_privilege('anon', 'public.auto_accept_care_request(uuid, uuid)', 'execute'), false,
  'anon no puede ejecutar auto_accept_care_request');

select * from finish();
rollback;
