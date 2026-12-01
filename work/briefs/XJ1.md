# XJ1 — IMPLEMENTADOR (haiku) — «Guía de hoy» en el registro y fuera la columna
**Reporte:** `work/out/XJ1/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XJ1: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-01-ronda17-guia-de-hoy.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/plans/2026-12-01-ronda17-guia-de-hoy.md` (manda); `docs/superpowers/specs/2026-11-30-ingredientes-y-avance-del-dia-design.md` (su sección 4 queda reemplazada); `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/components/guide/**` (NO `GuiaPage`), `src/pages/plan/HoyPage.tsx` y su test, `src/pages/plan/AgendaPage.tsx` y su test. NADA de `src/components/plan/BottomNav*`, `src/components/plan/PlanShell*`, `e2e/**`, docs (XJ2). **No hagas `db reset`**.

## Qué construir
Los puntos 2, 3 y 4 del plan, EXACTOS:
- Mueve `ConsejoCompacto` sin cambiar su comportamiento.
- Quita `GuiaSemanal` de Hoy y de Agenda: una sola columna.
- Borra `GuiaSemanal.tsx`, su test y las funciones del modelo que queden sin uso (`grep` antes de borrar).

Vitest:
- `diaDelPlan` y `consejoDelDia`: día 1, el día que da la vuelta, sin entradas y entradas no publicadas;
- `GuiaDelDia`: cargando, error con «Reintentar», vacío sin nada, consejo con «Guía de hoy · Día 3» y despliegue Sí / Evita / Pasos, enlace a `/guia`;
- Hoy: «Guía de hoy» dentro del registro solo cuando la semana ya cargó, y nunca «Consejos de esta semana»;
- Agenda: sin «Consejos de esta semana».

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une, corre la e2e y las revisiones RJ1 ‖ RJ2.`
