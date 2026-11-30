# XN3 — IMPLEMENTADOR (haiku) — arreglos de la revisión
**Reporte:** `work/out/XN3/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XN3: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-11-29-ronda9-ordenada.md` (plan e interfaces exactas); `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md` (manda sobre el diseño del 24/11 en pagos: ahora SÍ se muestran datos de transferencia de demostración y el formulario de comprobante en la suscripción del paciente); `docs/superpowers/specs/2026-11-29-inicio-vitalidad-psicologia-design.md`. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos:** los que nombren los BLOCKING de `work/out/RN1/report.md` y `work/out/RN2/report.md` (y en la segunda vuelta `work/out/RN3-v1/report.md`). SQL solo en una migración NUEVA `supabase/migrations/20261129000021_arreglos_ronda9.sql` con prueba `supabase/tests/17_arreglos_ronda9.sql`. Tienes la base local para ti: `npx supabase db reset` y `npx supabase test db` permitidos.
**Lee además:** `work/out/E2E-RN.txt` (y `E2E-RN2.txt` si existe), `work/out/XN1/report.md`, `work/out/XN2/report.md`.
Arregla CADA BLOCKING con el cambio mínimo y su prueba; luego non-blocking baratos (≤ 10 min). Para e2e rojos: corre el spec solo, clasifica (prueba vieja / app / entorno) y arregla. Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban (1 on, 2 off, 3 off); los specs que cambian fases usan el candado de `e2e/helpers.ts`.
En el reporte, tabla hallazgo → arreglado (archivo:línea) / no reproducido (evidencia).

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena corre la e2e completa y la re-revisión RN3.`
