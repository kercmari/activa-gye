# XM3 — IMPLEMENTADOR (haiku) — planes por consultas: flujo de 2 pasos, beneficios, plan activo, Admin → Planes y AgendarCita
**Reporte:** `work/out/XM3/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XM3: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-05-ronda22-consultas-solicitudes.md` (DISEÑO + plan con INTERFACES EXACTAS: manda; úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md`; `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Animaciones (rondas 19–20):** si animas algo, importa GSAP SOLO desde `src/lib/motion.ts`, respeta reducir movimiento y no cambies portadas ni escenas existentes.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/components/pagos/**` (`PlanesYPago.tsx`, `ComprobanteForm.tsx` si hace falta) y sus tests; `src/components/panel/PagosTab.tsx` y su test; `src/pages/plan/SuscribirmePage.tsx` y su test; `src/pages/admin/AdminPlanesPage.tsx` y su test; `src/components/psicologia/AgendarCita.tsx` y su test. NADA de `supabase/**`, `src/data/**`, `src/auth/**` (R1) ni de los archivos de los otros agentes de tu fase (lista en el plan, tabla «Fases»). **No hagas `db reset`** ni `supabase test db` (otros usan la base).
**Lee:** el plan, secciones **1 y 3 («Planes», «Plan activo», «Admin → Planes», «AgendarCita»; textos EXACTOS)** y 4.

## Qué construir
- `PlanesYPago`: 2 pasos (sin «Elige tu nutricionista»; `choosePatientPlan(plan, null)`), beneficios de cada plan (`features`) con ícono check; semana gratis igual.
- Plan activo en `PagosTab` y `SuscribirmePage`: «Te quedan X de Y consultas · vence el …» con `repo.getMyConsultBalance()` y la barra de la ronda 19 (`BarraProgreso`); «Incluye:» + beneficios; nada de recetas.
- Admin → Planes: «Consultas al mes» (0..60) en lugar de «Recetas al mes».
- `AgendarCita`: «Te quedan N consultas este mes»; con 0, el texto, botón deshabilitado y «Ver planes»; `SIN_CONSULTAS` muestra ese texto.
- Vitest de todo lo anterior (con y sin saldo, 0 consultas, error). Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban; los specs que cambian fases usan el candado de `e2e/helpers.ts`.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une y lanza R3 (XM7 ‖ XM8 ‖ XM9).`
