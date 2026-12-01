# XQ2 — IMPLEMENTADOR (haiku) — detalle de la comida con lista de ingredientes y tip
**Reporte:** `work/out/XQ2/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XQ2: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-11-30-ronda11-ingredientes-avance.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-11-30-ingredientes-y-avance-del-dia-design.md` (manda); `scripts/data/comidas-principales.json` (datos: no cambies su contenido); `docs/superpowers/specs/2026-11-29-inicio-vitalidad-psicologia-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/components/plan/MealDetail.tsx` (NUEVO) y su test, `src/components/plan/TrialItemRow.tsx` y su test, `src/components/plan/DayActivities.tsx` y su test, `src/components/templates/DayEditor.tsx` (solo la línea que pinta `item.detail` en la lista) y su test. NO toques `supabase/**`, `scripts/**` (XQ1), `src/pages/plan/**`, `src/components/plan/CheckinCard*`, `src/components/plan/RecetasPaciente*` (XQ3). **No hagas `db reset`** (XQ1 usa la base).

## Qué construir
1. `parseMealDetail` y `MealDetail` EXACTOS del plan. Pantalla: porción como párrafo; subtítulo pequeño «Ingredientes» + `<ul>` con viñetas (`list-disc pl-5`); el tip en un recuadro `rounded-xl bg-emerald-50 text-emerald-900 p-3` con ícono `Leaf` de lucide (`aria-hidden`) y rótulo en negrita «Tip de preparación saludable». Sin formato: párrafo `whitespace-pre-line` como hoy. Bien a 360 px (sin desbordar).
2. Úsalo en `TrialItemRow` (dentro de «Ver detalle», conservando `id={detailId}` en el contenedor), `DayActivities` y la lista de `DayEditor` (el `TextArea` de edición NO cambia: la nutricionista sigue editando el texto).
3. Tests: parse con formato (intro, 5 ingredientes, tip), sin formato, con ingredientes sin tip; render de la lista (`getAllByRole('listitem')`) y del tip; `TrialItemRow` al abrir «Ver detalle» muestra la lista.
Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban; los specs que cambian fases usan el candado de `e2e/helpers.ts`.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une, corre la e2e completa y las revisiones RQ1 ‖ RQ2.`
