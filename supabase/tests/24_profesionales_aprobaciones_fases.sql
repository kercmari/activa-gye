-- Pruebas de la migración 28 (ronda 18, XK1): fases solo para la dueña, cambio de nutricionista
-- y aprobaciones pendientes.
-- Usuarios: a24 = admin dueña (manages_phases); b24 = admin sin fases (admin2);
-- p24a = paciente con suscripción y nutricionista f; p24b = paciente sin suscripción;
-- p24c = paciente que llena la nutricionista h; p24d = paciente con suscripción y solicitud abierta;
-- n24f, n24g, n24h, n24i = nutricionistas (cupo 1 cada una, con free_patient_limit = 1); pn24 = solicitud pendiente.
begin;
select plan(22);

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
  ('00000000-0000-0000-0000-000000002400', 'authenticated', 'authenticated', 'admin24@test.local', '{"full_name":"Dueña Veinticuatro"}'),
  ('00000000-0000-0000-0000-000000002401', 'authenticated', 'authenticated', 'admin24b@test.local', '{"full_name":"Admin Sin Fases"}'),
  ('00000000-0000-0000-0000-000000002411', 'authenticated', 'authenticated', 'pac24a@test.local', '{"full_name":"Paciente a","birth_date":"1990-05-10"}'),
  ('00000000-0000-0000-0000-000000002412', 'authenticated', 'authenticated', 'pac24b@test.local', '{"full_name":"Paciente b","birth_date":"1991-06-11"}'),
  ('00000000-0000-0000-0000-000000002413', 'authenticated', 'authenticated', 'pac24c@test.local', '{"full_name":"Paciente c","birth_date":"1992-07-12"}'),
  ('00000000-0000-0000-0000-000000002414', 'authenticated', 'authenticated', 'pac24d@test.local', '{"full_name":"Paciente d","birth_date":"1993-08-13"}'),
  ('00000000-0000-0000-0000-000000002421', 'authenticated', 'authenticated', 'nut24f@test.local', '{"full_name":"Nutri F","birth_date":"1985-03-03"}'),
  ('00000000-0000-0000-0000-000000002422', 'authenticated', 'authenticated', 'nut24g@test.local', '{"full_name":"Nutri G","birth_date":"1986-04-04"}'),
  ('00000000-0000-0000-0000-000000002423', 'authenticated', 'authenticated', 'nut24h@test.local', '{"full_name":"Nutri H","birth_date":"1987-05-05"}'),
  ('00000000-0000-0000-0000-000000002424', 'authenticated', 'authenticated', 'nut24i@test.local', '{"full_name":"Nutri I","birth_date":"1988-06-06"}'),
  ('00000000-0000-0000-0000-000000002430', 'authenticated', 'authenticated', 'pn24@test.local', '{"full_name":"Nutri Pendiente","birth_date":"1989-07-07","account_type":"nutricionista"}');

update public.profiles set role = 'admin', manages_phases = true where id = '00000000-0000-0000-0000-000000002400';
update public.profiles set role = 'admin', manages_phases = false where id = '00000000-0000-0000-0000-000000002401';
update public.profiles set role = 'nutricionista' where id in
  ('00000000-0000-0000-0000-000000002421', '00000000-0000-0000-0000-000000002422',
   '00000000-0000-0000-0000-000000002423', '00000000-0000-0000-0000-000000002424');

-- Suscripciones activas de a y d (vigentes 30 días), con el plan básico.
insert into public.patient_subscriptions (patient_id, plan_id, status, current_period_end, recipes_left, nutritionist_id)
select v.pid, (select id from public.subscription_plans where name = 'Plan básico'), 'activa',
       now() + interval '30 days', 5, v.nutri
  from (values
    ('00000000-0000-0000-0000-000000002411'::uuid, '00000000-0000-0000-0000-000000002421'::uuid),
    ('00000000-0000-0000-0000-000000002414'::uuid, null::uuid)) as v(pid, nutri);

-- a tiene aceptada con f; c llena la nutricionista h; d tiene una solicitud abierta.
insert into public.care_requests (patient_id, nutritionist_id, status, accepted_at) values
  ('00000000-0000-0000-0000-000000002411', '00000000-0000-0000-0000-000000002421', 'aceptada', now()),
  ('00000000-0000-0000-0000-000000002413', '00000000-0000-0000-0000-000000002423', 'aceptada', now());
insert into public.care_requests (patient_id, status) values
  ('00000000-0000-0000-0000-000000002414', 'abierta');

-- ============ Fases y cupo: solo la dueña ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002401');
select throws_ok($$ select public.admin_set_settings(true, true, false, 1000) $$, '42501', 'SOLO_DUENA',
  'la admin sin fases no cambia fases ni cupo');
select is(public.manages_phases(), false, 'la admin sin fases no tiene manages_phases');
select pg_temp.as_super();

select pg_temp.as_user('00000000-0000-0000-0000-000000002400');
select lives_ok($$ select public.admin_set_settings(true, true, false, 1000) $$,
  'la dueña cambia fases y cupo');
select is(public.manages_phases(), true, 'la dueña tiene manages_phases');
select pg_temp.as_super();

-- ============ Nadie se pone manages_phases con update ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002411');
select throws_ok($$ update public.profiles set manages_phases = true where id = auth.uid() $$, 'P0001', 'ROL_PROTEGIDO',
  'una paciente no se pone manages_phases con update');
select pg_temp.as_super();

select pg_temp.as_user('00000000-0000-0000-0000-000000002401');
select throws_ok($$ update public.profiles set manages_phases = true where id = auth.uid() $$, 'P0001', 'ROL_PROTEGIDO',
  'la admin sin fases no se pone manages_phases con update');
select pg_temp.as_super();
select is((select manages_phases from public.profiles where id = '00000000-0000-0000-0000-000000002401'), false,
  'manages_phases de la admin sin fases sigue en false');

-- ============ Cambiar de nutricionista ============
-- Sin suscripción activa.
select pg_temp.as_user('00000000-0000-0000-0000-000000002412');
select throws_ok($$ select public.change_my_nutritionist('00000000-0000-0000-0000-000000002422') $$, 'P0001', 'SIN_SUSCRIPCION',
  'sin suscripción activa no cambia de nutricionista');
select pg_temp.as_super();

-- El mismo nutricionista.
select pg_temp.as_user('00000000-0000-0000-0000-000000002411');
select throws_ok($$ select public.change_my_nutritionist('00000000-0000-0000-0000-000000002421') $$, 'P0001', 'YA_ES_TU_NUTRI',
  'no se puede elegir al nutricionista que ya la atiende');
-- Nutricionista llena (h tiene una paciente y cupo 1).
select throws_ok($$ select public.change_my_nutritionist('00000000-0000-0000-0000-000000002423') $$, 'P0001', 'NUTRI_NO_DISPONIBLE',
  'no se cambia a una nutricionista sin cupo');
-- Cambio correcto a g (sin carga).
select lives_ok($$ select public.change_my_nutritionist('00000000-0000-0000-0000-000000002422') $$,
  'la paciente a cambia a la nutricionista g con cupo');
select pg_temp.as_super();

select is((select count(*)::int from public.care_requests
            where patient_id = '00000000-0000-0000-0000-000000002411' and status = 'aceptada'
              and nutritionist_id = '00000000-0000-0000-0000-000000002422'), 1,
  'la paciente a tiene una aceptada con la nutricionista g');
select is((select count(*)::int from public.care_requests
            where patient_id = '00000000-0000-0000-0000-000000002411' and status = 'finalizada'
              and nutritionist_id = '00000000-0000-0000-0000-000000002421'), 1,
  'la aceptada anterior con la nutricionista f pasa a finalizada');
select is((select nutritionist_id from public.patient_subscriptions
            where patient_id = '00000000-0000-0000-0000-000000002411' and status = 'activa'),
  '00000000-0000-0000-0000-000000002422'::uuid, 'la suscripción guarda a la nutricionista g');

-- Con una solicitud abierta: se cancela al cambiar.
select pg_temp.as_user('00000000-0000-0000-0000-000000002414');
select lives_ok($$ select public.change_my_nutritionist('00000000-0000-0000-0000-000000002424') $$,
  'la paciente d elige a la nutricionista i');
select pg_temp.as_super();
select is((select count(*)::int from public.care_requests
            where patient_id = '00000000-0000-0000-0000-000000002414' and status = 'abierta'), 0,
  'la solicitud abierta de d se cancela');

-- Fase 2 apagada: no se cambia.
update public.app_settings set phase2 = false where id = 1;
select pg_temp.as_user('00000000-0000-0000-0000-000000002411');
select throws_ok($$ select public.change_my_nutritionist('00000000-0000-0000-0000-000000002423') $$, 'P0001', 'FASE_NO_ACTIVA',
  'con la fase 2 apagada no se cambia de nutricionista');
select pg_temp.as_super();
update public.app_settings set phase2 = true where id = 1;

-- ============ Aprobaciones: solicitudes de nutricionista pendientes ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002400');
select is(json_array_length(public.admin_pending_nutritionists()), 1,
  'la dueña ve la solicitud de nutricionista pendiente');
select pg_temp.as_super();

select pg_temp.as_user('00000000-0000-0000-0000-000000002411');
select throws_ok($$ select public.admin_pending_nutritionists() $$, '42501', 'SOLO_ADMIN',
  'una paciente no ve las solicitudes pendientes');
select pg_temp.as_super();

-- ============ anon no ejecuta las RPC nuevas ============
select is(has_function_privilege('anon', 'public.change_my_nutritionist(uuid)', 'execute'), false,
  'anon no ejecuta change_my_nutritionist');
select is(has_function_privilege('anon', 'public.admin_pending_nutritionists()', 'execute'), false,
  'anon no ejecuta admin_pending_nutritionists');
select is(has_function_privilege('anon', 'public.manages_phases()', 'execute'), false,
  'anon no ejecuta manages_phases');

select * from finish();
rollback;
