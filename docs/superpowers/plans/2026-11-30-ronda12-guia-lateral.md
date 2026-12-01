# Ronda 12 — Guía como columna lateral en Mi plan (plan)

> Ejecución: `work/ronda12.sh` (espera a que termine `work/ronda11.sh`). Haiku implementa, opus revisa, ≤ 20 min por fase, agentes en paralelo. Nunca push, deploy ni nube.

**Diseño:** `docs/superpowers/specs/2026-11-30-ingredientes-y-avance-del-dia-design.md`, secciones 4 y 5 (mandan).

| Fase | Agentes (paralelo) | Qué |
|---|---|---|
| R1 | **XG1** ‖ **XG2** ‖ **XS1** (haiku) | XG1 `[guia]`: `GuiaSemanal` + `consejosDeLaSemana` + layout de Hoy y Agenda. XG2 `[menu]`: quitar «Guía» del menú, tests del Header, e2e de navegación, docs. XS1 `[psicologia]`: Empezar en la portada, rótulo legible, tarjetas sin íconos decorativos (redes solo si existen). |
| R2 | — | gates + e2e completa sobre main |
| R3 | **RG1** ‖ **RG2** (opus) | RG1 código/pruebas; RG2 pantallas 360/1280 |
| R4 (si DO NOT SHIP) | **XG3** → e2e → **RG3** | arreglos y re-revisión (hasta 2 vueltas) |

## Interfaces exactas
- `src/components/guide/guideModel.ts`: `export function consejosDeLaSemana(entries: GuideEntry[], semana: number, cuantos = 3): GuideEntry[]` (solo `published`, orden `sort`, inicio `(semana * cuantos) % total`, da la vuelta, sin repetir si total < cuantos).
- `src/components/guide/GuiaSemanal.tsx`: `export default function GuiaSemanal({ semana }: { semana: number })` — carga `repo.listGuide()`; raíz `<aside aria-labelledby="guia-semanal-titulo">` con h2 «Consejos de esta semana».
- La semana se calcula en la página con la semana gratis (`trial.started_on`, `trial.today`); sin semana → 0.
- `src/data/psicologos.ts`: `Psicologo.redes?: { instagram?: string; facebook?: string; tiktok?: string; web?: string }`.
