# XG2 — IMPLEMENTADOR (haiku) — quitar «Guía» del menú superior
**Reporte:** `work/out/XG2/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XG2: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-11-30-ronda12-guia-lateral.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-11-30-ingredientes-y-avance-del-dia-design.md` (secciones 4 y 5 mandan); `docs/superpowers/specs/2026-11-29-inicio-vitalidad-psicologia-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/components/layout/Header.tsx` y su test, `src/pages/GuiaPage.tsx` (solo el `back` del `PageHeader`: si el usuario está en sesión vuelve a `/mi-plan/hoy`, si no a `/`) y su test, `e2e/navegacion.spec.ts` y cualquier `e2e/*.spec.ts` que haga clic en «Guía» del menú, `docs/entrega/PRUEBA-DE-BOTONES.md`, `docs/entrega/FASES.md` (solo si nombra la Guía en el menú). NO toques `src/pages/plan/**`, `src/components/guide/**` (XG1).

## Qué construir
1. Quita `{ to: '/guia', label: 'Guía' }` del menú de escritorio y móvil. Tests del Header: el menú queda «Inicio, Deportes, Conócenos, Contacto» (cambia la aserción, no la quites).
2. `/guia` sigue funcionando (ruta en `App.tsx` intacta); el pie de página puede mantener su enlace si lo tiene.
3. e2e: `navegacion.spec.ts` ya no espera «Guía» en el menú pero sí que `/guia` abre (200 y h1).
4. Docs: `PRUEBA-DE-BOTONES.md` — fila del menú sin Guía; nueva fila «Consejos de esta semana → Ver toda la guía».
Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban; los specs que cambian fases usan el candado de `e2e/helpers.ts`.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une, corre la e2e completa y las revisiones RG1 ‖ RG2.`
