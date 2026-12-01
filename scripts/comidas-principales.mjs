// Genera supabase/migrations/20261130000024_ingredientes_comidas_principales.sql (Migración 24, ronda 11).
// Uso: node scripts/comidas-principales.mjs   (desde la raíz del repo)
// Lee scripts/data/comidas-principales.json (23 comidas principales: desayuno, almuerzo y cena).
// Agrega a plan_template_items y a trial_items (kind = 'comida', título igual, sin «Ingredientes:» aún)
// el bloque con ingredientes y tip. Formato del detalle: <porción>, línea vacía, «Ingredientes:»,
// viñetas «- …», línea vacía, «Tip de preparación saludable: …». Idempotente.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const IN = resolve(ROOT, 'scripts/data/comidas-principales.json');
const OUT = resolve(ROOT, 'supabase/migrations/20261130000024_ingredientes_comidas_principales.sql');
const MAX = 1000;

const data = JSON.parse(readFileSync(IN, 'utf8'));
const comidas = data.comidas;

// Literal E'…' de Postgres: escapa barra invertida, comilla simple y saltos de línea.
const lit = (s) => `E'${s.replace(/\\/g, '\\\\').replace(/'/g, "''").replace(/\n/g, '\\n')}'`;
const plain = (s) => `'${s.replace(/'/g, "''")}'`;

// Bloque EXACTO del diseño (empieza con dos saltos de línea; sin porción).
const bloqueDe = (c) => {
  if (!Array.isArray(c.ingredientes) || c.ingredientes.length === 0) {
    throw new Error(`«${c.titulo}»: sin ingredientes`);
  }
  if (typeof c.tip !== 'string' || c.tip.trim() === '') {
    throw new Error(`«${c.titulo}»: sin tip`);
  }
  const lineas = [
    '',
    '',
    'Ingredientes:',
    ...c.ingredientes.map((i) => `- ${i}`),
    '',
    `Tip de preparación saludable: ${c.tip}`,
  ];
  return lineas.join('\n');
};

const titulos = new Set();
const filas = comidas.map((c) => {
  if (titulos.has(c.titulo)) throw new Error(`título repetido: «${c.titulo}»`);
  titulos.add(c.titulo);
  const bloque = bloqueDe(c);
  // Techo: la porción mínima ya ocupa algo; si el bloque solo pasa de 1000, no cabe nunca.
  if (bloque.length > MAX) {
    throw new Error(`«${c.titulo}»: el bloque mide ${bloque.length} caracteres (máximo ${MAX})`);
  }
  return { titulo: c.titulo, bloque };
});

const valores = filas
  .map((f) => `    (${plain(f.titulo)}, ${lit(f.bloque)})`)
  .join(',\n');

const sql = `-- Migración 24 (ronda 11): ingredientes y tip de preparación saludable en las 3 comidas principales.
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
${valores}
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
  if exists (select 1 from public.plan_template_items where detail like '%Ingredientes:%' and char_length(detail) > ${MAX})
     or exists (select 1 from public.trial_items where detail like '%Ingredientes:%' and char_length(detail) > ${MAX}) then
    raise exception 'ingredientes: algún detalle pasa de ${MAX} caracteres';
  end if;

  return v_n;
end
$$;

revoke all on function public.aplicar_ingredientes_comidas() from public, anon, authenticated;

select public.aplicar_ingredientes_comidas();
`;

writeFileSync(OUT, sql);
console.log(`Escrito ${OUT} con ${filas.length} comidas principales.`);
