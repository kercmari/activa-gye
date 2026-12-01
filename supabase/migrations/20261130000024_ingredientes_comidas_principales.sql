-- Migración 24 (ronda 11): ingredientes y tip de preparación saludable en las 3 comidas principales.
-- GENERADA por scripts/comidas-principales.mjs desde scripts/data/comidas-principales.json. No editar a mano.
-- Solo desayuno, almuerzo y cena (kind = 'comida' con título de la lista). Colaciones, rutinas y hábitos no cambian.
-- Agrega el bloque al final del detalle de plan_template_items y de trial_items (semanas ya asignadas)
-- cuyo detalle aún no contiene «Ingredientes:». Así no pisa lo que la nutricionista ya cambió. Idempotente.

create or replace function public.aplicar_ingredientes_comidas() returns int
language plpgsql security definer set search_path = public as $$
declare
  v_n int;
begin
  with bloques(titulo, bloque) as (values
    ('Bolón de verde al horno con huevo', E'\n\nIngredientes:\n- 1 plátano verde rallado (1 puño)\n- 1 cucharada de queso fresco\n- 1 huevo\n- 1 cucharadita de aceite\n- Sal al gusto (poca)\n\nTip de preparación saludable: Hornea el bolón a 200 °C unos 20 minutos en vez de freírlo, y cocina el huevo en agua: ahorras mucho aceite.'),
    ('Tigrillo light', E'\n\nIngredientes:\n- 1 taza de verde cocido y picado\n- ¼ de cebolla paiteña picada\n- 1 huevo\n- 1 cucharada de queso fresco\n- 1 cucharadita de aceite\n- Cilantro al gusto\n\nTip de preparación saludable: Cocina el verde en agua antes de saltearlo y usa una sartén antiadherente con solo una cucharadita de aceite.'),
    ('Humita', E'\n\nIngredientes:\n- 2 humitas medianas (choclo molido, huevo y queso fresco)\n- 1 taza de agua de hierbas (manzanilla, cedrón o hierbaluisa)\n\nTip de preparación saludable: Prepara la masa sin manteca y cocínala al vapor en la hoja de choclo; toma la bebida sin azúcar.'),
    ('Avena con frutas', E'\n\nIngredientes:\n- ½ taza de avena en hojuelas\n- 1 taza de leche descremada\n- ½ taza de mora o papaya picada\n- 1 pizca de canela\n\nTip de preparación saludable: Endulza con la fruta y la canela en lugar de azúcar; agrega la fruta al final para conservar su fibra.'),
    ('Colada de avena con banano', E'\n\nIngredientes:\n- 3 cucharadas de avena\n- 1 taza de agua o leche descremada\n- ½ banano maduro\n- 1 rama de canela y 1 clavo de olor\n\nTip de preparación saludable: El banano maduro ya endulza: no le pongas azúcar ni panela, y sírvela tibia.'),
    ('Pan integral con queso fresco y tomate', E'\n\nIngredientes:\n- 1 pan integral pequeño\n- 2 cucharadas de queso fresco\n- 1 tomate pequeño en rodajas\n- Orégano al gusto\n\nTip de preparación saludable: Elige pan cuyo primer ingrediente sea harina integral y caliéntalo en tostadora, sin mantequilla.'),
    ('Tortilla de maíz con huevo y aguacate', E'\n\nIngredientes:\n- 2 tortillas de maíz\n- 1 huevo\n- ¼ de aguacate\n- Tomate y cilantro picados\n\nTip de preparación saludable: Calienta las tortillas en un sartén seco, sin aceite; el aguacate ya aporta la grasa saludable del plato.'),
    ('Encebollado de pescado', E'\n\nIngredientes:\n- 1 taza de pescado (albacora o similar)\n- 1 puño de yuca cocida\n- ½ cebolla paiteña curtida en limón\n- 1 tomate\n- Cilantro y comino\n- Limón al gusto\n\nTip de preparación saludable: Sírvelo sin chifles ni pan, y reemplázalos por más cebolla curtida y tomate.'),
    ('Seco de pollo con arroz', E'\n\nIngredientes:\n- ½ taza de pollo sin piel\n- ½ taza de arroz cocido\n- ½ pimiento y ½ cebolla\n- 1 tomate\n- Naranjilla o jugo de naranja\n- Cilantro, ajo y comino\n- ½ taza de ensalada de lechuga y tomate\n\nTip de preparación saludable: Retira la piel del pollo antes de cocinar y espesa la salsa con las verduras licuadas, no con harina.'),
    ('Menestra de lenteja con pescado a la plancha', E'\n\nIngredientes:\n- 1 taza de lenteja cocida\n- 1 filete de pescado (del tamaño de la palma)\n- ½ taza de arroz cocido\n- Cebolla, pimiento y ajo para el refrito\n- Cilantro y comino\n\nTip de preparación saludable: Haz el refrito con una cucharadita de aceite y cocina el pescado a la plancha con limón, sin apanar.'),
    ('Caldo de gallina criolla', E'\n\nIngredientes:\n- ½ presa de gallina sin piel\n- 1 choclo pequeño\n- 1 yuca pequeña\n- Cebolla blanca, ajo y zanahoria\n- Cilantro picado\n\nTip de preparación saludable: Retira la grasa que flota cuando el caldo se enfría un poco, y usa poca sal: la gallina y las verduras ya dan sabor.'),
    ('Corvina al vapor con ensalada', E'\n\nIngredientes:\n- 1 filete de corvina (palma de mano)\n- 1 papa pequeña\n- 1 tomate y ¼ de cebolla para la ensalada\n- Limón, ajo y hierbas al gusto\n\nTip de preparación saludable: Cocina la corvina al vapor o envuelta en papel aluminio con limón y hierbas; aliña la ensalada con limón en vez de mayonesa.'),
    ('Tortilla de verde con ensalada', E'\n\nIngredientes:\n- 1 taza de verde rallado\n- 1 huevo para unir\n- 1 cucharada de queso fresco\n- 1 pepino\n- Limón y cilantro\n\nTip de preparación saludable: Dora las tortillas en sartén antiadherente o al horno, sin freírlas en aceite abundante.'),
    ('Pollo a la plancha con arroz integral', E'\n\nIngredientes:\n- 1 pechuga pequeña de pollo (palma)\n- ½ taza de arroz integral cocido\n- ¼ de aguacate\n- Ajo, limón y comino para adobar\n\nTip de preparación saludable: Adoba el pollo con limón, ajo y comino al menos 20 minutos antes: queda jugoso a la plancha sin aceite extra.'),
    ('Arroz con fréjol y ensalada', E'\n\nIngredientes:\n- ½ taza de arroz cocido\n- 1 taza de fréjol cocido\n- 1 taza de col morada rallada\n- Zanahoria rallada y limón\n- Cebolla y ajo para el refrito\n\nTip de preparación saludable: Remoja el fréjol la noche anterior y cocínalo sin tocino ni chorizo; el arroz con fréjol juntos dan una buena proteína.'),
    ('Caldo de pescado con verde', E'\n\nIngredientes:\n- 1 taza de pescado\n- 1 plátano verde pequeño\n- ½ cebolla y 1 tomate\n- Ajo, cilantro y comino\n\nTip de preparación saludable: Cocina el verde dentro del caldo en lugar de freírlo y no le agregues maní ni crema.'),
    ('Ceviche de camarón con choclo', E'\n\nIngredientes:\n- 1 taza de camarón cocido\n- ½ choclo cocido\n- Jugo de 3 limones y 1 naranja\n- ½ cebolla paiteña y 1 tomate\n- Cilantro picado\n\nTip de preparación saludable: Usa poca salsa de tomate y nada de mayonesa; acompaña con choclo en vez de chifles o canguil frito.'),
    ('Pescado a la plancha con ensalada', E'\n\nIngredientes:\n- 1 filete de pescado (palma de mano)\n- ½ taza de arroz cocido\n- 1 tomate y 1 pepino\n- Limón y ajo\n\nTip de preparación saludable: Cocina el pescado en sartén caliente con unas gotas de aceite y limón; la piel se dora sola, sin apanado.'),
    ('Sopa de pollo con fideos', E'\n\nIngredientes:\n- ½ presa de pollo sin piel\n- ¼ de taza de fideos\n- 1 taza de verduras (zanahoria, vainita, zapallo)\n- Cebolla, ajo y cilantro\n\nTip de preparación saludable: Pon más verduras que fideos y quita la grasa del caldo; evita los cubitos de caldo, que tienen mucha sal.'),
    ('Tortilla de espinaca con queso', E'\n\nIngredientes:\n- 2 huevos\n- 1 taza de espinaca picada\n- 1 cucharada de queso fresco\n- ¼ de cebolla picada\n- 1 cucharadita de aceite\n\nTip de preparación saludable: Saltea la espinaca un minuto antes de agregar el huevo batido y cocina a fuego bajo con tapa, sin dar vuelta en aceite.'),
    ('Sánduche integral de atún', E'\n\nIngredientes:\n- 1 pan integral\n- 1 lata pequeña de atún en agua, escurrida\n- 1 tomate en rodajas\n- Hojas de lechuga\n- Limón al gusto\n\nTip de preparación saludable: Elige atún en agua y mézclalo con limón o un poco de yogur natural en vez de mayonesa.'),
    ('Quinua con pollo y verduras', E'\n\nIngredientes:\n- ½ taza de quinua cocida\n- ½ presa de pollo a la plancha\n- 1 taza de verduras (brócoli, zanahoria, pimiento)\n- Ajo y comino\n\nTip de preparación saludable: Lava bien la quinua antes de cocinarla para quitarle el amargor y saltea las verduras poco tiempo para que queden crujientes.'),
    ('Sopa de lenteja con verduras', E'\n\nIngredientes:\n- ½ taza de lenteja\n- 1 zanahoria\n- 1 taza de zapallo picado\n- ½ cebolla y ajo\n- Cilantro y comino\n\nTip de preparación saludable: Licúa una parte del zapallo para espesar la sopa sin harina ni crema.')
  ),
  p as (
    update public.plan_template_items i
       set detail = case when i.detail is null then substr(b.bloque, 3) else i.detail || b.bloque end
      from bloques b
     where i.kind = 'comida' and i.title = b.titulo and coalesce(i.detail, '') not like '%Ingredientes:%'
    returning 1
  ),
  t as (
    update public.trial_items i
       set detail = case when i.detail is null then substr(b.bloque, 3) else i.detail || b.bloque end
      from bloques b
     where i.kind = 'comida' and i.title = b.titulo and coalesce(i.detail, '') not like '%Ingredientes:%'
    returning 1
  )
  select (select count(*) from p)::int + (select count(*) from t)::int into v_n;

  -- Ningún detalle que este bloque tocó puede pasar del límite de la tabla (1000 caracteres).
  if exists (select 1 from public.plan_template_items where detail like '%Ingredientes:%' and char_length(detail) > 1000)
     or exists (select 1 from public.trial_items where detail like '%Ingredientes:%' and char_length(detail) > 1000) then
    raise exception 'ingredientes: algún detalle pasa de 1000 caracteres';
  end if;

  return v_n;
end
$$;

revoke all on function public.aplicar_ingredientes_comidas() from public, anon, authenticated;

select public.aplicar_ingredientes_comidas();
