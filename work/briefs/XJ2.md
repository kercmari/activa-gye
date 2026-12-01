# XJ2 — IMPLEMENTADOR (haiku) — barra de Mi plan sin Guía, e2e y docs
**Reporte:** `work/out/XJ2/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XJ2: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-01-ronda17-guia-de-hoy.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/plans/2026-12-01-ronda17-guia-de-hoy.md` (manda); `docs/superpowers/specs/2026-11-30-ingredientes-y-avance-del-dia-design.md` (su sección 4 queda reemplazada); `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/components/plan/BottomNav.tsx`, `src/components/plan/PlanShell.tsx` y sus tests, `e2e/**`, `FASES.md`, `docs/entrega/**`. NADA de `src/components/guide/**`, `src/pages/plan/HoyPage*`, `src/pages/plan/AgendaPage*` (XJ1). El menú de ADMIN «Guía» (`AdminShell`) NO cambia. **No hagas `db reset`**.

## Qué construir
- El punto 1 del plan, en lo que toca la barra.
- e2e: actualiza los que buscan la pestaña «Guía» de Mi plan o «Consejos de esta semana». Ahora en Hoy se ve «Guía de hoy · Día N» debajo del registro, y «Ver toda la guía» lleva a `/guia`.
  - Agrega en `e2e/semana.spec.ts` un caso: paciente en Hoy → ve «Guía de hoy» → despliega un consejo → «Ver toda la guía» abre `/guia`.
  - La barra de Mi plan tiene 3 pestañas.
- Docs: Mi plan sin la pestaña Guía; «Guía de hoy» dentro del registro diario.
Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban; los specs que cambian fases usan el candado de `e2e/helpers.ts`.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une, corre la e2e y las revisiones RJ1 ‖ RJ2.`
