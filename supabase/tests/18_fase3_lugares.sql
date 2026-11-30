-- Pruebas de la migración 22 (XP1): datos referenciales de los lugares y admin_places_completeness().
-- Las afirmaciones de datos miran el seed tal como queda tras `db reset` (el seed llama a fill_reference_place_data()).
-- Admin = a18; paciente = c18.
begin;
select plan(25);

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

-- ============ 1. Tras la migración, todo lugar publicado del seed tiene precio, horario y servicios ============
select ok(not exists (select 1 from public.places where published and price_from is null), 'todo lugar publicado del seed tiene precio');
select ok(not exists (select 1 from public.places where published and hours is null), 'todo lugar publicado del seed tiene horario');
select ok(not exists (select 1 from public.places where published and cardinality(services) = 0), 'todo lugar publicado del seed tiene servicios');
select is((select count(*)::int from public.places where verified_at is not null), 0, 'la migración no marca verified_at');

-- ============ Datos de prueba (como superusuario) ============
insert into auth.users (id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000180', 'authenticated', 'authenticated', 'admin18@test.local', '{"full_name":"Admin Dieciocho"}'),
  ('00000000-0000-0000-0000-0000000018c1', 'authenticated', 'authenticated', 'pac18@test.local', '{"full_name":"Paciente Dieciocho","birth_date":"1990-05-10"}');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-000000000180';

-- P_GYM: gimnasio sin datos → 25.
-- P_PRICED: natación con precio y servicios propios → se conserva todo lo que ya tenía.
-- P_VER: boxeo verificado y sin precio → 30, sin tocar verified_at.
-- P_MULTI: natación y gimnasios → gana natación (primero en la prioridad) → 35.
-- P_NOSPORT: sin deporte → otras → 10.
insert into public.places (id, name, lat, lng, published, price_from, price_note, services, verified_at) values
  ('00000000-0000-0000-0000-000000001801', 'Test Gym', -2.15, -79.90, true, null, null, '{}', null),
  ('00000000-0000-0000-0000-000000001802', 'Test Piscina Propia', -2.15, -79.90, true, 99, 'Mi plan', array['spa'], null),
  ('00000000-0000-0000-0000-000000001803', 'Test Boxeo Verificado', -2.15, -79.90, true, null, null, '{}', '2026-01-01 10:00:00+00'),
  ('00000000-0000-0000-0000-000000001804', 'Test Multi', -2.15, -79.90, true, null, null, '{}', null),
  ('00000000-0000-0000-0000-000000001805', 'Test Sin Deporte', -2.15, -79.90, true, null, null, '{}', null);
insert into public.place_sports (place_id, sport_id) values
  ('00000000-0000-0000-0000-000000001801', 'gimnasios'),
  ('00000000-0000-0000-0000-000000001802', 'natacion'),
  ('00000000-0000-0000-0000-000000001803', 'boxeo'),
  ('00000000-0000-0000-0000-000000001804', 'natacion'),
  ('00000000-0000-0000-0000-000000001804', 'gimnasios');

-- Misma función que usa la migración 23 sobre los lugares de prueba.
select public.fill_reference_place_data();

-- ============ 2. Resultados de la migración sobre los lugares de prueba ============
select is((select price_from from public.places where id = '00000000-0000-0000-0000-000000001801'), 25::numeric, 'un gimnasio sin precio queda con 25');
select is((select price_note from public.places where id = '00000000-0000-0000-0000-000000001801'), 'Plan mensual desde $25 (referencial)', 'el gimnasio queda con su nota referencial');
select ok((select hours->'mon' from public.places where id = '00000000-0000-0000-0000-000000001801') = '[["06:00","22:00"]]'::jsonb, 'el gimnasio queda con horario de lunes 06:00–22:00');
select is(cardinality((select services from public.places where id = '00000000-0000-0000-0000-000000001801')), 4, 'el gimnasio queda con sus 4 servicios típicos');
select is((select price_from from public.places where id = '00000000-0000-0000-0000-000000001802'), 99::numeric, 'un lugar que ya tenía precio conserva su valor');
select is((select price_note from public.places where id = '00000000-0000-0000-0000-000000001802'), 'Mi plan', 'un lugar que ya tenía nota conserva su nota');
select ok((select hours from public.places where id = '00000000-0000-0000-0000-000000001802') is not null, 'un lugar sin horario recibe horario');
select is((select services from public.places where id = '00000000-0000-0000-0000-000000001802'), array['spa']::text[], 'un lugar con servicios propios conserva sus servicios');
select is((select verified_at from public.places where id = '00000000-0000-0000-0000-000000001803'), '2026-01-01 10:00:00+00'::timestamptz, 'verified_at no se toca');
select is((select price_from from public.places where id = '00000000-0000-0000-0000-000000001803'), 30::numeric, 'boxeo verificado sin precio recibe 30');
select is((select price_from from public.places where id = '00000000-0000-0000-0000-000000001804'), 35::numeric, 'natación gana a gimnasios en la prioridad');
select is((select price_from from public.places where id = '00000000-0000-0000-0000-000000001805'), 10::numeric, 'un lugar sin deporte cae en otras (10)');
select is((select price_note from public.places where id = '00000000-0000-0000-0000-000000001805'), 'Desde $10 por visita (referencial)', 'otras trae su nota referencial');

-- ============ 3. admin_places_completeness() ============
select pg_temp.as_user('00000000-0000-0000-0000-000000000180');
select is((public.admin_places_completeness()->>'total')::int, (select count(*)::int from public.places where published = true), 'total cuenta los lugares publicados');
select is((public.admin_places_completeness()->>'with_price')::int, (public.admin_places_completeness()->>'total')::int, 'todos los publicados tienen precio');
select is((public.admin_places_completeness()->>'with_hours')::int, (public.admin_places_completeness()->>'total')::int, 'todos los publicados tienen horario');
select is((public.admin_places_completeness()->>'with_services')::int, (public.admin_places_completeness()->>'total')::int, 'todos los publicados tienen servicios');
select is((public.admin_places_completeness()->>'verified')::int, 1, 'solo el lugar verificado cuenta como verificado');

select pg_temp.as_user('00000000-0000-0000-0000-0000000018c1');
select throws_ok($$ select public.admin_places_completeness() $$, '42501', 'SOLO_ADMIN', 'el paciente no puede leer el conteo');

select pg_temp.as_super();
select ok(not has_function_privilege('anon', 'public.admin_places_completeness()', 'execute'), 'anon no puede ejecutar el conteo');
select ok(has_function_privilege('authenticated', 'public.admin_places_completeness()', 'execute'), 'authenticated puede ejecutar el conteo (la función valida admin)');

select * from finish();
rollback;
