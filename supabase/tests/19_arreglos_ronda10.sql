-- Pruebas de la migración 23 (XP4): fill_reference_place_data() y su uso en el seed.
begin;
select plan(11);

select ok(exists (select 1 from pg_proc where proname = 'fill_reference_place_data' and pronamespace = 'public'::regnamespace), 'existe public.fill_reference_place_data()');
select ok(not has_function_privilege('anon', 'public.fill_reference_place_data()', 'execute'), 'anon no puede ejecutar el relleno');
select ok(not has_function_privilege('authenticated', 'public.fill_reference_place_data()', 'execute'), 'authenticated no puede ejecutar el relleno');
select ok(not exists (select 1 from public.places where published and price_from is null), 'tras db reset, todo lugar publicado tiene precio (el seed llamó al relleno)');
select ok(not exists (select 1 from public.places where published and hours is null), 'tras db reset, todo lugar publicado tiene horario');

-- Filas de prueba: un gimnasio vacío, un boxeo verificado vacío y un lugar con datos propios.
insert into public.places (id, name, lat, lng, published, price_from, price_note, services, verified_at) values
  ('00000000-0000-0000-0000-000000001901', 'Test 19 Gym', -2.15, -79.90, true, null, null, '{}', null),
  ('00000000-0000-0000-0000-000000001902', 'Test 19 Boxeo', -2.15, -79.90, true, null, null, '{}', '2026-01-01 10:00:00+00'),
  ('00000000-0000-0000-0000-000000001903', 'Test 19 Propio', -2.15, -79.90, true, 50, 'Mi precio', array['spa'], null);
insert into public.place_sports (place_id, sport_id) values
  ('00000000-0000-0000-0000-000000001901', 'gimnasios'),
  ('00000000-0000-0000-0000-000000001902', 'boxeo');

select public.fill_reference_place_data();

select is((select price_from from public.places where id = '00000000-0000-0000-0000-000000001901'), 25::numeric, 'un gimnasio vacío recibe 25');
select ok((select verified_at is null from public.places where id = '00000000-0000-0000-0000-000000001901'), 'el gimnasio sigue sin verified_at');
select is((select price_from from public.places where id = '00000000-0000-0000-0000-000000001902'), 30::numeric, 'un boxeo verificado sin precio recibe 30');
select is((select price_from from public.places where id = '00000000-0000-0000-0000-000000001903'), 50::numeric, 'un lugar con precio propio no se pisa');

-- Idempotencia: una segunda pasada no cambia nada.
create temp table snap as select id, price_from, price_note, hours, services, verified_at from public.places
  where id::text like '00000000-0000-0000-0000-00000000190%';
select public.fill_reference_place_data();
select is((select count(*)::int from (select id, price_from, price_note, hours, services, verified_at from public.places
  where id::text like '00000000-0000-0000-0000-00000000190%' except select * from snap) d), 0,
  'la segunda pasada no cambia precios, notas, horarios, servicios ni verified_at');
select ok((select price_note from public.places where id = '00000000-0000-0000-0000-000000001903') = 'Mi precio', 'la nota propia se conserva');

select * from finish();
rollback;
