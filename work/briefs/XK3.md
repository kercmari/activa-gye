# XK3 — IMPLEMENTADOR (haiku) — paciente: pestaña Profesionales
**Reporte:** `work/out/XK3/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XK3: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-01-ronda18-profesionales-aprobaciones-fases.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md` (manda); `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** los de la sección «UI paciente (XK3)» del plan con sus tests, y `src/components/pagos/ElegirNutricionista.tsx` SOLO para agregar las props opcionales. NADA de `src/pages/admin/**`, `src/components/admin/**`, `src/App.tsx` (XK4), `src/data/**`, `supabase/**`. **No hagas `db reset`**.

## Qué construir
La sección 1 del diseño, con sus textos EXACTOS, y las tarjetas de psicólogos tal como se ven en `/psicologia`.

Vitest:
- con la suscripción activa: «Cambiar de nutricionista» → lista sin el actual ni VITGO → confirmar → `changeMyNutritionist(id)`;
- sin nutricionista asignado: «Elegir mi nutricionista»;
- sin suscripción: las franjas «Suscríbete para…» con «Suscribirme»;
- con la fase 3 apagada: sin psicólogos;
- con la fase 3 encendida y suscripción: «Elige tu psicólogo» con las tarjetas;
- `?tab=nutricionista` abre «Profesionales»;
- errores visibles.
Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban; los specs que cambian fases usan el candado de `e2e/helpers.ts`.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une y lanza R3 (XK5 ‖ XK6).`
