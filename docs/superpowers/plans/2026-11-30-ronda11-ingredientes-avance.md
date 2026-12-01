# Ronda 11 — ingredientes de las comidas principales + aviso claro del día (plan)

> Ejecución: `work/ronda11.sh`. Haiku implementa, opus revisa, ≤ 20 min por fase, agentes en paralelo, worktrees `activa-gye-wt/<id>`. Nunca push, deploy ni nube.

**Diseño:** `docs/superpowers/specs/2026-11-30-ingredientes-y-avance-del-dia-design.md` (manda). **Datos:** `scripts/data/comidas-principales.json` (escrito por el orquestador; no cambies su contenido).

| Fase | Agentes (paralelo) | Qué |
|---|---|---|
| R1 | **XQ1** ‖ **XQ2** ‖ **XQ3** (haiku) | XQ1 `[sql]`: generador + migración 24 + pgTAP 20. XQ2 `[comida]`: `MealDetail` y su uso. XQ3 `[hoy]`: aviso «Para abrir el Día N», «registro de hoy» y recetas solo en Hoy (fuera de la Agenda). |
| R2 | — | gates + `db reset`/`test db` + e2e completa sobre main |
| R3 | **RQ1** ‖ **RQ2** (opus) | RQ1 base y datos; RQ2 pantallas 360/1280 |
| R4 (si DO NOT SHIP) | **XQ4** → e2e → **RQ3** | arreglos y re-revisión (hasta 2 vueltas) |

## Interfaces exactas
- Formato del `detail`: ver diseño. Separadores exactos: una línea vacía, la línea `Ingredientes:`, una línea `- <texto>` por ingrediente, una línea vacía, la línea `Tip de preparación saludable: <tip>`.
- `scripts/comidas-principales.mjs` (node, sin dependencias) lee el JSON y escribe `supabase/migrations/20261130000024_ingredientes_comidas_principales.sql`.
- `src/components/plan/MealDetail.tsx`: `export function parseMealDetail(text: string): { intro: string; ingredients: string[]; tip: string | null }` y `export default function MealDetail({ text, id }: { text: string; id?: string })`. Sin formato → `ingredients = []`, `tip = null`, `intro = text`.
- Tarjeta del registro: `CheckinCard` raíz con `id="registro-de-hoy"` y `tabIndex={-1}`.
- `MisRecetas` acepta `ocultarSiVacio?: boolean` (por defecto `false`); con `true` devuelve `null` mientras carga y si la lista está vacía.
