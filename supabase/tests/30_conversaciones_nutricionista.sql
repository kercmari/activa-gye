-- Pruebas de la migración 34: el nutricionista ve las conversaciones con sus pacientes aceptados, no las de otros.
begin;
select plan(7);

create or replace function pg_temp.as_user(uid uuid) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
end $$;

update public.app_settings set phase1 = true, phase2 = true, patient_limit = 1000 where id = 1;

insert into auth.users (id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000003011', 'authenticated', 'authenticated', 'pa30@test.local', '{"full_name":"Paciente a30","birth_date":"1990-05-10"}'),
  ('00000000-0000-0000-0000-000000003012', 'authenticated', 'authenticated', 'pb30@test.local', '{"full_name":"Paciente b30","birth_date":"1991-06-11"}'),
  ('00000000-0000-0000-0000-000000003013', 'authenticated', 'authenticated', 'pc30@test.local', '{"full_name":"Paciente c30","birth_date":"1992-07-12"}'),
  ('00000000-0000-0000-0000-000000003021', 'authenticated', 'authenticated', 'na30@test.local', '{"full_name":"Nutri a30","birth_date":"1985-03-03"}'),
  ('00000000-0000-0000-0000-000000003022', 'authenticated', 'authenticated', 'nb30@test.local', '{"full_name":"Nutri b30","birth_date":"1986-04-04"}');
update public.profiles set role = 'nutricionista'
 where id in ('00000000-0000-0000-0000-000000003021', '00000000-0000-0000-0000-000000003022');

insert into public.care_requests (id, patient_id, nutritionist_id, status, message, accepted_at) values
  ('00000000-0000-0000-0000-0000000030a1', '00000000-0000-0000-0000-000000003011', '00000000-0000-0000-0000-000000003021', 'aceptada', 'Quiero ordenar mis comidas', now()),
  ('00000000-0000-0000-0000-0000000030a2', '00000000-0000-0000-0000-000000003012', '00000000-0000-0000-0000-000000003021', 'abierta', 'Quiero bajar de peso', null),
  ('00000000-0000-0000-0000-0000000030a3', '00000000-0000-0000-0000-000000003013', '00000000-0000-0000-0000-000000003022', 'aceptada', 'De otra nutricionista', now());
insert into public.care_request_messages (care_request_id, sender_id, body) values
  ('00000000-0000-0000-0000-0000000030a1', '00000000-0000-0000-0000-000000003011', 'Para el lunes: quiero una cena ligera');

select pg_temp.as_user('00000000-0000-0000-0000-000000003021');
select is(json_array_length(public.list_my_care_conversations()), 1, 'la nutricionista ve su paciente aceptado (la abierta va en «Solicitudes para ti»)');
select is((select e->>'last_message' from json_array_elements(public.list_my_care_conversations()) e
            where e->>'id' = '00000000-0000-0000-0000-0000000030a1'),
  'Para el lunes: quiero una cena ligera', 'trae el último mensaje del paciente');
select is((select count(*)::int from json_array_elements(public.list_my_care_conversations()) e
            where e->>'id' = '00000000-0000-0000-0000-0000000030a3'), 0, 'no ve la de otra nutricionista');

select pg_temp.as_user('00000000-0000-0000-0000-000000003011');
select is(public.list_my_care_conversations()::text, '[]', 'un paciente recibe []');

reset role;
update public.app_settings set phase2 = false where id = 1;
select pg_temp.as_user('00000000-0000-0000-0000-000000003021');
select is(public.list_my_care_conversations()::text, '[]', 'con la fase 2 apagada: []');

reset role;
select ok(not has_function_privilege('anon', 'public.list_my_care_conversations()', 'execute'), 'anon no la puede ejecutar');
select ok(has_function_privilege('authenticated', 'public.list_my_care_conversations()', 'execute'), 'authenticated sí');

select * from finish();
rollback;
