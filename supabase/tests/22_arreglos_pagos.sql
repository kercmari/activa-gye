-- Pruebas de la migración 26 (ronda 15, XC1): nombre del nutricionista real y renovar con el propio.
-- Usuarios: a22 = admin; n22a..n22e = nutricionistas (cupo 1 cada una); p22a..p22f = pacientes.
-- Cada escenario usa su propio paciente y nutricionista para no pisarse.
begin;
select plan(19);

-- Actuar como un usuario autenticado y volver a superusuario.
create or replace function pg_temp.as_user(uid uuid) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
end $$;

create or replace function pg_temp.as_super() returns void
language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claims', '', true);
end $$;

-- ============ Datos (como superusuario; el trigger crea los perfiles) ============
update public.app_settings set phase1 = true, phase2 = true, phase3 = false, patient_limit = 1000,
                               free_patient_limit = 1 where id = 1;

insert into auth.users (id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000002200', 'authenticated', 'authenticated', 'admin22@test.local', '{"full_name":"Admin Veintidos"}'),
  ('00000000-0000-0000-0000-000000002211', 'authenticated', 'authenticated', 'nut22a@test.local', '{"full_name":"Nutri Veintidos A","birth_date":"1985-03-03"}'),
  ('00000000-0000-0000-0000-000000002212', 'authenticated', 'authenticated', 'nut22b@test.local', '{"full_name":"Nutri Veintidos B","birth_date":"1986-04-04"}'),
  ('00000000-0000-0000-0000-000000002213', 'authenticated', 'authenticated', 'nut22c@test.local', '{"full_name":"Nutri Veintidos C","birth_date":"1987-05-05"}'),
  ('00000000-0000-0000-0000-000000002214', 'authenticated', 'authenticated', 'nut22d@test.local', '{"full_name":"Nutri Veintidos D","birth_date":"1988-06-06"}'),
  ('00000000-0000-0000-0000-000000002215', 'authenticated', 'authenticated', 'nut22e@test.local', '{"full_name":"Nutri Veintidos E","birth_date":"1989-07-07"}'),
  ('00000000-0000-0000-0000-000000002221', 'authenticated', 'authenticated', 'pac22a@test.local', '{"full_name":"Paciente Veintidos A","birth_date":"1990-05-10"}'),
  ('00000000-0000-0000-0000-000000002222', 'authenticated', 'authenticated', 'pac22b@test.local', '{"full_name":"Paciente Veintidos B","birth_date":"1991-06-11"}'),
  ('00000000-0000-0000-0000-000000002223', 'authenticated', 'authenticated', 'pac22c@test.local', '{"full_name":"Paciente Veintidos C","birth_date":"1992-07-12"}'),
  ('00000000-0000-0000-0000-000000002224', 'authenticated', 'authenticated', 'pac22d@test.local', '{"full_name":"Paciente Veintidos D","birth_date":"1993-08-13"}'),
  ('00000000-0000-0000-0000-000000002225', 'authenticated', 'authenticated', 'pac22e@test.local', '{"full_name":"Paciente Veintidos E","birth_date":"1994-09-14"}'),
  ('00000000-0000-0000-0000-000000002226', 'authenticated', 'authenticated', 'pac22f@test.local', '{"full_name":"Paciente Veintidos F","birth_date":"1995-10-15"}');

update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-000000002200';
update public.profiles set role = 'nutricionista' where id in
  ('00000000-0000-0000-0000-000000002211', '00000000-0000-0000-0000-000000002212',
   '00000000-0000-0000-0000-000000002213', '00000000-0000-0000-0000-000000002214',
   '00000000-0000-0000-0000-000000002215');

insert into public.patient_intakes (user_id, weight_kg, height_cm) values
  ('00000000-0000-0000-0000-000000002221', 82.0, 170.0),
  ('00000000-0000-0000-0000-000000002222', 70.0, 165.0),
  ('00000000-0000-0000-0000-000000002223', 75.0, 168.0),
  ('00000000-0000-0000-0000-000000002224', 77.0, 169.0),
  ('00000000-0000-0000-0000-000000002225', 78.0, 171.0),
  ('00000000-0000-0000-0000-000000002226', 79.0, 172.0);

-- ============ 1. Elegido lleno al aprobar ============
-- La paciente a elige Plan avanzado con la nutricionista a (aún con cupo).
select pg_temp.as_user('00000000-0000-0000-0000-000000002221');
select lives_ok($$ select public.choose_patient_plan(
                    (select id from public.subscription_plans where name = 'Plan avanzado'),
                    '00000000-0000-0000-0000-000000002211') $$,
  'la paciente a elige Plan avanzado con la nutricionista a');
select pg_temp.as_super();
-- Otra paciente llena el cupo de la nutricionista a antes de la aprobación.
insert into public.care_requests (patient_id, nutritionist_id, status, accepted_at) values
  ('00000000-0000-0000-0000-000000002222', '00000000-0000-0000-0000-000000002211', 'aceptada', now());
select set_config('t.inv22a', (select id::text from public.invoices
  where payer_id = '00000000-0000-0000-0000-000000002221' and kind = 'suscripcion_paciente' and status = 'pendiente'), true);

select pg_temp.as_user('00000000-0000-0000-0000-000000002200');
select lives_ok($$ select public.mark_invoice_paid(current_setting('t.inv22a')::uuid) $$,
  'la administradora aprueba con la nutricionista a llena');
select pg_temp.as_super();
select is((select nutritionist_id from public.patient_subscriptions
            where patient_id = '00000000-0000-0000-0000-000000002221' and status = 'activa'),
  null::uuid, 'sin cupo, la suscripción queda sin nutricionista');
select is((select count(*)::int from public.care_requests
            where patient_id = '00000000-0000-0000-0000-000000002221' and status = 'abierta'), 1,
  'sin cupo, queda una solicitud abierta para la paciente a');

select pg_temp.as_user('00000000-0000-0000-0000-000000002221');
select is((select nutritionist_name from public.my_patient_subscription()), null::text,
  'Mi suscripción no muestra nombre sin nutricionista asignada');
select is((select nutritionist_id from public.my_patient_subscription()), null::uuid,
  'Mi suscripción no muestra id sin nutricionista asignada');

-- ============ 2. Otro nutricionista acepta desde la bolsa ============
select pg_temp.as_super();
select set_config('t.req22a', (select id::text from public.care_requests
  where patient_id = '00000000-0000-0000-0000-000000002221' and status = 'abierta'), true);
select pg_temp.as_user('00000000-0000-0000-0000-000000002212');
select lives_ok($$ select public.accept_care_request(current_setting('t.req22a')::uuid) $$,
  'la nutricionista b toma la solicitud de la bolsa');
select pg_temp.as_user('00000000-0000-0000-0000-000000002221');
select is((select nutritionist_name from public.my_patient_subscription()), 'Nutri Veintidos B',
  'Mi suscripción muestra a la nutricionista que aceptó');
select is((select nutritionist_id from public.my_patient_subscription()),
  '00000000-0000-0000-0000-000000002212'::uuid, 'Mi suscripción guarda el id de la nutricionista que aceptó');

-- ============ 3. Elegido con cupo ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002223');
select lives_ok($$ select public.choose_patient_plan(
                    (select id from public.subscription_plans where name = 'Plan básico'),
                    '00000000-0000-0000-0000-000000002213') $$,
  'la paciente c elige Plan básico con la nutricionista c');
select pg_temp.as_super();
select set_config('t.inv22c', (select id::text from public.invoices
  where payer_id = '00000000-0000-0000-0000-000000002223' and kind = 'suscripcion_paciente' and status = 'pendiente'), true);
select pg_temp.as_user('00000000-0000-0000-0000-000000002200');
select lives_ok($$ select public.mark_invoice_paid(current_setting('t.inv22c')::uuid) $$,
  'la administradora aprueba con la nutricionista c con cupo');
select pg_temp.as_user('00000000-0000-0000-0000-000000002223');
select is((select nutritionist_name from public.my_patient_subscription()), 'Nutri Veintidos C',
  'con cupo, el nombre es el de la elegida');
select pg_temp.as_super();
select is((select count(*)::int from public.care_requests
            where patient_id = '00000000-0000-0000-0000-000000002223' and status = 'aceptada'), 1,
  'la paciente c queda con una aceptada');

-- ============ 4. Renovar con el propio nutricionista aunque esté lleno ============
insert into public.care_requests (patient_id, nutritionist_id, status, accepted_at) values
  ('00000000-0000-0000-0000-000000002224', '00000000-0000-0000-0000-000000002214', 'aceptada', now());

select pg_temp.as_user('00000000-0000-0000-0000-000000002224');
select ok(exists (select 1 from json_array_elements(public.list_available_nutritionists()) e
                   where e->>'id' = '00000000-0000-0000-0000-000000002214'),
  'la paciente d ve a su nutricionista d aunque el cupo lo ocupa ella');
select is((select (e->>'free_slots')::int from json_array_elements(public.list_available_nutritionists()) e
            where e->>'id' = '00000000-0000-0000-0000-000000002214'), 1,
  'para la paciente d, el cupo de su nutricionista d cuenta 1 libre');
select pg_temp.as_user('00000000-0000-0000-0000-000000002225');
select ok(not exists (select 1 from json_array_elements(public.list_available_nutritionists()) e
                       where e->>'id' = '00000000-0000-0000-0000-000000002214'),
  'otra paciente no ve a la nutricionista d llena');

-- ============ 5. Pendiente: devuelve el elegido ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002226');
select lives_ok($$ select public.choose_patient_plan(
                    (select id from public.subscription_plans where name = 'Plan básico'),
                    '00000000-0000-0000-0000-000000002215') $$,
  'la paciente f elige Plan básico con la nutricionista e');
select is((select nutritionist_name from public.my_patient_subscription()), 'Nutri Veintidos E',
  'con la suscripción pendiente, el nombre es el de la elegida');
select is((select nutritionist_id from public.my_patient_subscription()),
  '00000000-0000-0000-0000-000000002215'::uuid, 'con la suscripción pendiente, el id es el de la elegida');

select * from finish();
rollback;
