-- Pruebas de la migración 24 (ronda 11): ingredientes y tip en las 3 comidas principales.
-- Usa la función public.aplicar_ingredientes_comidas() y el paciente 0004 del seed (semana asignada).
begin;
select plan(20);

create temp table lista(titulo text);
insert into lista(titulo) values
  ('Bolón de verde al horno con huevo'), ('Tigrillo light'), ('Humita'), ('Avena con frutas'),
  ('Colada de avena con banano'), ('Pan integral con queso fresco y tomate'), ('Tortilla de maíz con huevo y aguacate'),
  ('Encebollado de pescado'), ('Seco de pollo con arroz'), ('Menestra de lenteja con pescado a la plancha'),
  ('Caldo de gallina criolla'), ('Corvina al vapor con ensalada'), ('Tortilla de verde con ensalada'),
  ('Pollo a la plancha con arroz integral'), ('Arroz con fréjol y ensalada'),
  ('Caldo de pescado con verde'), ('Ceviche de camarón con choclo'), ('Pescado a la plancha con ensalada'),
  ('Sopa de pollo con fideos'), ('Tortilla de espinaca con queso'), ('Sánduche integral de atún'),
  ('Quinua con pollo y verduras'), ('Sopa de lenteja con verduras');

-- 1-3: la función existe y no la puede ejecutar anon ni authenticated.
select ok(exists (select 1 from pg_proc where proname = 'aplicar_ingredientes_comidas' and pronamespace = 'public'::regnamespace), 'existe public.aplicar_ingredientes_comidas()');
select ok(not has_function_privilege('anon', 'public.aplicar_ingredientes_comidas()', 'execute'), 'anon no puede ejecutar la función');
select ok(not has_function_privilege('authenticated', 'public.aplicar_ingredientes_comidas()', 'execute'), 'authenticated no puede ejecutar la función');

-- 4-5: las 23 comidas principales de las plantillas tienen ingredientes y tip.
select ok((select count(*) from public.plan_template_items i where i.kind = 'comida' and i.title in (select titulo from lista)) > 0,
  'hay comidas principales en las plantillas');
select is(
  (select count(*)::int from public.plan_template_items i where i.kind = 'comida' and i.title in (select titulo from lista)
     and i.detail like '%Ingredientes:%' and i.detail like '%Tip de preparación saludable:%'),
  (select count(*)::int from public.plan_template_items i where i.kind = 'comida' and i.title in (select titulo from lista)),
  'cada comida principal de la plantilla tiene Ingredientes y Tip');

-- 6-7: colaciones, rutinas y hábitos no reciben el bloque.
select is((select count(*)::int from public.plan_template_items i where i.kind = 'comida' and i.at_time in ('10:30', '16:30') and i.detail like '%Ingredientes:%'),
  0, 'las colaciones (10:30 y 16:30) no tienen Ingredientes');
select is((select count(*)::int from public.plan_template_items i where i.kind in ('rutina', 'habito') and i.detail like '%Ingredientes:%'),
  0, 'rutinas y hábitos no tienen Ingredientes');

-- 8-9: «Bolón de verde al horno con huevo» conserva su porción y lleva «- 1 huevo».
select ok(exists (select 1 from public.plan_template_items i where i.title = 'Bolón de verde al horno con huevo')
  and not exists (select 1 from public.plan_template_items i where i.title = 'Bolón de verde al horno con huevo' and i.detail not like '1 bolón mediano%'),
  'el Bolón empieza con su porción original');
select ok(exists (select 1 from public.plan_template_items i where i.title = 'Bolón de verde al horno con huevo')
  and not exists (select 1 from public.plan_template_items i where i.title = 'Bolón de verde al horno con huevo' and i.detail not like '%- 1 huevo%'),
  'el Bolón contiene la línea «- 1 huevo»');

-- 10-12: sin duplicados, la función es idempotente y ningún detalle pasa de 1000 caracteres.
select is((select count(*)::int from public.plan_template_items i
            where (length(i.detail) - length(replace(i.detail, 'Ingredientes:', ''))) / length('Ingredientes:') > 1),
  0, 'ningún detalle de plantilla tiene dos «Ingredientes:»');
select is(public.aplicar_ingredientes_comidas(), 0, 'volver a ejecutar la función no cambia nada');
select is((select count(*)::int from public.plan_template_items i where char_length(i.detail) > 1000), 0, 'ningún detalle de plantilla pasa de 1000 caracteres');

-- 13-14: la semana asignada del seed (paciente 0004) recibe el bloque en sus comidas principales.
select ok((select count(*) from public.trial_items t where t.user_id = '00000000-0000-4000-8000-000000000004' and t.kind = 'comida' and t.title in (select titulo from lista)) > 0,
  'la semana asignada del seed tiene comidas principales');
select is((select count(*)::int from public.trial_items t where t.user_id = '00000000-0000-4000-8000-000000000004' and t.kind = 'comida'
            and t.title in (select titulo from lista) and coalesce(t.detail, '') not like '%Ingredientes:%'),
  0, 'las comidas principales de la semana asignada ya tienen Ingredientes');

-- Ítems de semana nuevos para el paciente 0004: uno sin porción, uno con porción, uno ya editado y una colación.
insert into public.trial_items (user_id, day_number, at_time, kind, title, detail, sort) values
  ('00000000-0000-4000-8000-000000000004', 6, '07:30', 'comida', 'Tigrillo light', null, 90),
  ('00000000-0000-4000-8000-000000000004', 6, '07:30', 'comida', 'Humita', 'Mi porción: 2 humitas', 91),
  ('00000000-0000-4000-8000-000000000004', 6, '13:00', 'comida', 'Avena con frutas', E'Mi versión' || E'\n\n' || 'Ingredientes:' || E'\n- x', 92),
  ('00000000-0000-4000-8000-000000000004', 6, '10:30', 'comida', 'Fruta de temporada', null, 93);
-- Primera pasada tras los ítems nuevos: guarda cuántos cambió (se verifica en el test 19).
create temp table primera as select public.aplicar_ingredientes_comidas() as n;

-- 15: sin porción, el detalle empieza directo con «Ingredientes:» (sin líneas vacías al inicio).
select is((select left(t.detail, 13) from public.trial_items t where t.user_id = '00000000-0000-4000-8000-000000000004' and t.title = 'Tigrillo light' and t.sort = 90),
  'Ingredientes:', 'un ítem sin porción empieza con Ingredientes');
-- 16: con porción, la conserva y agrega el bloque al final.
select ok((select t.detail like 'Mi porción: 2 humitas' || E'\n\nIngredientes:%' from public.trial_items t where t.user_id = '00000000-0000-4000-8000-000000000004' and t.title = 'Humita' and t.sort = 91),
  'el ítem con porción conserva su texto y recibe el bloque');
-- 17-18: un detalle ya editado (con Ingredientes) no cambia; una colación no cambia.
select is((select t.detail from public.trial_items t where t.user_id = '00000000-0000-4000-8000-000000000004' and t.title = 'Avena con frutas' and t.sort = 92),
  'Mi versión' || E'\n\n' || 'Ingredientes:' || E'\n- x', 'un detalle ya editado con Ingredientes queda igual');
select is((select t.detail from public.trial_items t where t.user_id = '00000000-0000-4000-8000-000000000004' and t.title = 'Fruta de temporada' and t.sort = 93),
  null::text, 'una colación de la semana asignada no recibe el bloque');

-- 19-20: la función agrega el bloque a los dos ítems nuevos y, al repetirla, no toca nada.
select is((select n from primera), 2, 'la función completa solo los dos ítems de comida sin Ingredientes');
select is(public.aplicar_ingredientes_comidas(), 0, 'repetirla después no duplica ni cambia ítems');

select * from finish();
rollback;
