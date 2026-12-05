-- Pruebas de la migración 32: la lista de solicitudes abiertas dice a quién va dirigida cada una.
begin;
select plan(5);

create or replace function pg_temp.as_user(uid uuid) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
end $$;

update public.app_settings set phase1 = true, phase2 = true, patient_limit = 1000 where id = 1;

insert into auth.users (id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000002811', 'authenticated', 'authenticated', 'pa28@test.local', '{"full_name":"Paciente a28","birth_date":"1990-05-10"}'),
  ('00000000-0000-0000-0000-000000002812', 'authenticated', 'authenticated', 'pb28@test.local', '{"full_name":"Paciente b28","birth_date":"1991-06-11"}'),
  ('00000000-0000-0000-0000-000000002821', 'authenticated', 'authenticated', 'na28@test.local', '{"full_name":"Nutri a28","birth_date":"1985-03-03"}'),
  ('00000000-0000-0000-0000-000000002822', 'authenticated', 'authenticated', 'nb28@test.local', '{"full_name":"Nutri b28","birth_date":"1986-04-04"}');
update public.profiles set role = 'nutricionista'
 where id in ('00000000-0000-0000-0000-000000002821', '00000000-0000-0000-0000-000000002822');

-- Una dirigida a la nutricionista a y otra de la bolsa (sin dirigir).
insert into public.care_requests (patient_id, nutritionist_id, status, message) values
  ('00000000-0000-0000-0000-000000002811', '00000000-0000-0000-0000-000000002821', 'abierta', 'Quiero bajar de peso con un plan claro'),
  ('00000000-0000-0000-0000-000000002812', null, 'abierta', 'Solicitud de la bolsa');

select has_column('public', 'care_requests', 'nutritionist_id', 'care_requests sigue con nutritionist_id');

select pg_temp.as_user('00000000-0000-0000-0000-000000002821');
select is((select nutritionist_id from public.list_open_care_requests()
            where patient_id = '00000000-0000-0000-0000-000000002811'),
  '00000000-0000-0000-0000-000000002821'::uuid, 'la dirigida trae a quién va dirigida (para «Solicitudes para ti»)');
select is((select nutritionist_id from public.list_open_care_requests()
            where patient_id = '00000000-0000-0000-0000-000000002812'),
  null::uuid, 'la de la bolsa trae nutritionist_id vacío');

select pg_temp.as_user('00000000-0000-0000-0000-000000002822');
select is((select count(*)::int from public.list_open_care_requests()
            where patient_id = '00000000-0000-0000-0000-000000002811'), 0,
  'otra nutricionista sigue sin ver la dirigida');
select is((select count(*)::int from public.list_open_care_requests()
            where patient_id = '00000000-0000-0000-0000-000000002812'), 1,
  'la bolsa sigue visible para las demás');

select * from finish();
rollback;
