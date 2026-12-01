# XH1 — IMPLEMENTADOR (haiku) — recuadro de día completado con datos reales y columna sin parpadeo en Hoy
**Reporte:** `work/out/XH1/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XH1: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-11-30-ronda13-arreglos.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-11-30-ingredientes-y-avance-del-dia-design.md` (sección 6 manda); `docs/superpowers/specs/2026-11-29-inicio-vitalidad-psicologia-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/pages/plan/HoyPage.tsx` y su test, `e2e/semana.spec.ts`. NO toques `src/pages/plan/AgendaPage*`, `src/components/guide/**` (XH2), ni `supabase/**`. **No hagas `db reset`**.
**Lee:** `work/out/RQ2/report.md` (non-blocking 1, con archivo:línea y cómo reproducir) y `supabase/migrations/20261121000006_semana_gratis.sql` (cómo se calcula `current_day`: no la cambies).

## Qué construir (sección 6 del diseño, textos EXACTOS)
1. `AvisoAvance`, rama `current_day === null`: recuadro verde de día completado según el diseño (mañana / otra fecha). Si no hay día anterior completado, deja el mensaje actual.
2. Encabezado de Hoy en ese estado: muestra el día completado (el último con `completed_at`) con ✓ «Día completado», no un día cerrado.
3. `GuiaSemanal` se monta solo cuando la carga de la semana terminó (usa el estado del hook: ni con «cargando» ni antes).
4. Vitest: el caso de día completado con `current_day: null` + `completed_at` del día 1 + día 2 con `unlocked_on` = mañana → recuadro con el texto exacto; corrige el mock viejo que simulaba `current_day: 1` completo (cámbialo, no lo borres sin reemplazo). Caso cargando → sin columna.
5. e2e `semana.spec.ts`: paciente nuevo → guarda el registro → marca la mitad → ve «¡Día 1 completado!» y «se abre mañana».
Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban; los specs que cambian fases usan el candado de `e2e/helpers.ts`.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une, corre la e2e completa y las revisiones RH1 ‖ RH2.`
