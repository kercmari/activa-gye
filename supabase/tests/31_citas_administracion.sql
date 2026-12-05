-- Pruebas de la migración 35: la administración pide citas a cualquier profesional, sin plan ni consultas.
begin;
select plan(8);

create or replace function pg_temp.as_user(uid uuid) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
end $$;

update public.app_settings set phase1 = true, phase2 = true, phase3 = true, patient_limit = 1000 where id = 1;

insert into auth.users (id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000003101', 'authenticated', 'authenticated', 'ad31@test.local', '{"full_name":"Admin 31","birth_date":"1980-01-01"}'),
  ('00000000-0000-0000-0000-000000003102', 'authenticated', 'authenticated', 'ps31@test.local', '{"full_name":"Psico 31","birth_date":"1981-01-01"}'),
  ('00000000-0000-0000-0000-000000003103', 'authenticated', 'authenticated', 'nu31@test.local', '{"full_name":"Nutri 31","birth_date":"1982-01-01"}'),
  ('00000000-0000-0000-0000-000000003104', 'authenticated', 'authenticated', 'pa31@test.local', '{"full_name":"Paciente 31","birth_date":"1990-01-01"}');
select set_config('activa.allow_role_change', 'on', true);
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-000000003101';
update public.profiles set role = 'psicologo' where id = '00000000-0000-0000-0000-000000003102';
update public.profiles set role = 'nutricionista' where id = '00000000-0000-0000-0000-000000003103';

select pg_temp.as_user('00000000-0000-0000-0000-000000003101');
select lives_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000003102', 'psicologia',
  ((now() at time zone 'America/Guayaquil')::date + 3), 'manana', 'online', 'Cita de prueba de la administración') $$,
  'la administración pide cita al psicólogo sin suscripción');
select lives_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000003103', 'nutricion',
  ((now() at time zone 'America/Guayaquil')::date + 4), 'tarde', 'presencial', 'Cita con cualquier nutricionista') $$,
  'la administración pide cita a cualquier nutricionista (sin solicitud aceptada)');
select lives_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000003102', 'psicologia',
  ((now() at time zone 'America/Guayaquil')::date + 5), 'tarde', 'online', 'Segunda cita pendiente') $$, 'segunda pendiente');
select lives_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000003102', 'psicologia',
  ((now() at time zone 'America/Guayaquil')::date + 6), 'tarde', 'online', 'Tercera cita pendiente') $$,
  'sin el tope de 2 pendientes para la administración');
reset role;
select is((select count(*)::int from public.appointments
            where patient_id = '00000000-0000-0000-0000-000000003101' and subscription_id is null), 4,
  'las citas de la administración no usan consultas de ninguna suscripción');

select pg_temp.as_user('00000000-0000-0000-0000-000000003101');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000003104', 'nutricion',
  ((now() at time zone 'America/Guayaquil')::date + 3), 'manana', 'online', 'A un paciente no') $$,
  'PROFESIONAL_NO_VALIDO', 'a quien no es nutricionista, no');

select pg_temp.as_user('00000000-0000-0000-0000-000000003104');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000003102', 'psicologia',
  ((now() at time zone 'America/Guayaquil')::date + 3), 'manana', 'online', 'Sin plan no se puede') $$,
  'SIN_SUSCRIPCION', 'el paciente sin plan sigue sin poder pedir');

select pg_temp.as_user('00000000-0000-0000-0000-000000003103');
select throws_ok($$ select public.request_appointment('00000000-0000-0000-0000-000000003102', 'psicologia',
  ((now() at time zone 'America/Guayaquil')::date + 3), 'manana', 'online', 'Un nutricionista no pide') $$,
  'NO_PERMITIDO', 'un nutricionista no pide citas');

select * from finish();
rollback;
