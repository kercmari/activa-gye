-- Pruebas de las migraciones 36 y 37: 100 lugares publicados, cada uno con su propia foto y crédito válido.
begin;
select plan(7);

select is((select count(*)::int from public.places where published), 100, 'hay 100 lugares publicados');
select is((select count(distinct photo_url)::int from public.places where published), 100, 'cada lugar publicado tiene una foto distinta');
select is((select count(*)::int from public.places where published and (photo_credit is null or photo_url not like '/img/lugares/%')), 0,
  'todos los publicados tienen foto propia y crédito');
select is((select count(*)::int from public.places where not published), 200, 'los otros 200 quedan ocultos, no borrados');

select throws_ok(
  $$update public.places set photo_credit = '{"kind":"inventada","author":"x","license":"CC BY","source_url":"https://x"}' where id = (select id from public.places limit 1)$$,
  '23514', null, 'el crédito solo acepta kind lugar o referencial');
select throws_ok(
  $$update public.places set photo_credit = '{"kind":"referencial","author":"","license":"CC BY","source_url":"https://x"}' where id = (select id from public.places limit 1)$$,
  '23514', null, 'el crédito exige autor');
select ok(not has_function_privilege('anon', 'public.apply_curated_places()', 'execute'), 'anon no puede ejecutar apply_curated_places');

select * from finish();
rollback;
