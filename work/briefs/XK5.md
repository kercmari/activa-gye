# XK5 — IMPLEMENTADOR (haiku) — e2e: profesionales, aprobaciones y fases
**Reporte:** `work/out/XK5/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XK5: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-01-ronda18-profesionales-aprobaciones-fases.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md` (manda); `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `e2e/profesionales.spec.ts` y `e2e/aprobaciones.spec.ts` (nuevos), y los e2e existentes que nombren la pestaña «Mi nutricionista» o que entren a Fases con otra cuenta (cambio mínimo, sin debilitar). **No hagas `db reset`** (la cadena ya aplicó la migración 28).
**Lee:** `docs/entrega/CUENTAS-DE-PRUEBA.md`, `e2e/helpers.ts`, `e2e/pagos.spec.ts`, `e2e/fase2.spec.ts`.

## Qué construir
- `aprobaciones.spec.ts`:
  1. Un paciente nuevo se suscribe (con el helper de `pagos.spec.ts` o el mismo flujo).
  2. `admin2@activagye.test` entra a Admin → Aprobaciones, ve la solicitud y la aprueba.
  3. admin2 NO ve «Fases» en el menú, y `/admin/fases` le muestra «No tienes acceso».
  4. `admin@activagye.test` sí ve «Fases».
- `profesionales.spec.ts`:
  1. Un paciente con suscripción activa entra a Mi panel → Profesionales.
  2. Ve su nutricionista y «Cambiar de nutricionista». Si hay un segundo nutricionista con cupo en el seed, cambia y ve el nuevo nombre; si no, comprueba «Por ahora no hay nutricionistas con cupo».
  3. Con la fase 3 encendida (candado de helpers; déjala como estaba) ve «Elige tu psicólogo» con tarjetas.
  4. Un paciente sin suscripción ve «Suscríbete para elegir tu nutricionista».
Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban; los specs que cambian fases usan el candado de `e2e/helpers.ts`.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena corre la e2e completa y las revisiones RK1 ‖ RK2.`
