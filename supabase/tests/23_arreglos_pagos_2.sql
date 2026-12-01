-- Pruebas de la migración 27 (ronda 15, XC3): nutricionista elegido sin cupo al aprobar,
-- cuando la paciente ya tenía una solicitud aceptada con otra nutricionista.
-- Usuarios: a23 = admin; n23f, n23g = nutricionistas (cupo 1 cada una); p23g, p23h = pacientes.
begin;
select plan(6);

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
  ('00000000-0000-0000-0000-000000002300', 'authenticated', 'authenticated', 'admin23@test.local', '{"full_name":"Admin Veintitres"}'),
  ('00000000-0000-0000-0000-000000002321', 'authenticated', 'authenticated', 'nut23f@test.local', '{"full_name":"Nutri Veintitres F","birth_date":"1985-03-03"}'),
  ('00000000-0000-0000-0000-000000002322', 'authenticated', 'authenticated', 'nut23g@test.local', '{"full_name":"Nutri Veintitres G","birth_date":"1986-04-04"}'),
  ('00000000-0000-0000-0000-000000002331', 'authenticated', 'authenticated', 'pac23g@test.local', '{"full_name":"Paciente Veintitres G","birth_date":"1990-05-10"}'),
  ('00000000-0000-0000-0000-000000002332', 'authenticated', 'authenticated', 'pac23h@test.local', '{"full_name":"Paciente Veintitres H","birth_date":"1991-06-11"}');

update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-000000002300';
update public.profiles set role = 'nutricionista' where id in
  ('00000000-0000-0000-0000-000000002321', '00000000-0000-0000-0000-000000002322');

insert into public.patient_intakes (user_id, weight_kg, height_cm) values
  ('00000000-0000-0000-0000-000000002331', 82.0, 170.0),
  ('00000000-0000-0000-0000-000000002332', 70.0, 165.0);

-- La paciente g ya tiene una solicitud aceptada con la nutricionista f (otra que la elegida).
insert into public.care_requests (patient_id, nutritionist_id, status, accepted_at) values
  ('00000000-0000-0000-0000-000000002331', '00000000-0000-0000-0000-000000002321', 'aceptada', now());

-- La paciente g elige a la nutricionista g, que aún tiene cupo.
select pg_temp.as_user('00000000-0000-0000-0000-000000002331');
select lives_ok($$ select public.choose_patient_plan(
                    (select id from public.subscription_plans where name = 'Plan básico'),
                    '00000000-0000-0000-0000-000000002322') $$,
  'la paciente g elige Plan básico con la nutricionista g que tiene cupo');
select pg_temp.as_super();

-- Otra paciente llena el cupo de la nutricionista g antes de la aprobación.
insert into public.care_requests (patient_id, nutritionist_id, status, accepted_at) values
  ('00000000-0000-0000-0000-000000002332', '00000000-0000-0000-0000-000000002322', 'aceptada', now());
select set_config('t.inv23g', (select id::text from public.invoices
  where payer_id = '00000000-0000-0000-0000-000000002331' and kind = 'suscripcion_paciente' and status = 'pendiente'), true);

-- La administradora aprueba: la elegida ya no tiene cupo.
select pg_temp.as_user('00000000-0000-0000-0000-000000002300');
select lives_ok($$ select public.mark_invoice_paid(current_setting('t.inv23g')::uuid) $$,
  'la administradora aprueba con la nutricionista g llena y la paciente con una aceptada previa');
select pg_temp.as_super();

select is((select nutritionist_id from public.patient_subscriptions
            where patient_id = '00000000-0000-0000-0000-000000002331' and status = 'activa'),
  null::uuid, 'sin cupo, la suscripción no guarda a la nutricionista g no asignada');
select is((select count(*)::int from public.care_requests
            where patient_id = '00000000-0000-0000-0000-000000002331' and status = 'abierta'), 0,
  'con una aceptada previa no se abre otra solicitud');
select is((select count(*)::int from public.care_requests
            where patient_id = '00000000-0000-0000-0000-000000002331' and status = 'aceptada'), 1,
  'la paciente g sigue con una sola aceptada (la de la nutricionista f)');

-- Mi suscripción muestra a quien la atiende de verdad: la nutricionista f.
select pg_temp.as_user('00000000-0000-0000-0000-000000002331');
select is((select nutritionist_name from public.my_patient_subscription()), 'Nutri Veintitres F',
  'Mi suscripción muestra a la nutricionista que realmente atiende a la paciente');

select * from finish();
rollback;
