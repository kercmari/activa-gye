# XM2 — IMPLEMENTADOR (haiku) — datos TS: consultas, vitrina de nutricionistas, hilo y bandeja
**Reporte:** `work/out/XM2/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XM2: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-05-ronda22-consultas-solicitudes.md` (DISEÑO + plan con INTERFACES EXACTAS: manda; úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md`; `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Animaciones (rondas 19–20):** si animas algo, importa GSAP SOLO desde `src/lib/motion.ts`, respeta reducir movimiento y no cambies portadas ni escenas existentes.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/data/**` (tipos, supabase, mock, errores) y sus tests. Si algo existente deja de compilar por los tipos, cambio mínimo. NADA de `supabase/**` (XM1), `src/pages/**`, `src/components/**`. **No hagas `db reset`** ni `supabase test db` (otros usan la base).
**Lee:** el plan, secciones 1, 2 y **4 (manda)**; `src/data/supabase/appointments.ts` y `src/data/mock/citas.ts` (patrón de la ronda 21); `src/data/supabase/plan.ts`, `care.ts`; `src/data/mock/recetas.ts`.

## Qué construir
La sección 4 EXACTA, con los nombres de argumentos de la sección 2 (`p_nutritionist`, `p_message`, `p_id`, `p_body`, `p_accept`). `SubscriptionPlan.consult_quota`. El mock aplica las MISMAS reglas: consultas al aprobar; `requestAppointment` exige y descuenta consultas (`SIN_CONSULTAS`), devuelve al rechazar o cancelar; recetas sin límite; `requestNutritionist` con todos sus errores y la actualización de la abierta; hilo con participantes (admin incluido); `listMyThreads` con solicitudes y citas; `adminListCareRequests`. Textos de error en español en `errors.ts` para `SIN_CONSULTAS`, `SOLICITUD_MENSAJE`, `NUTRI_YA_ASIGNADO`, `NUTRI_SIN_CUPO` (texto de `SIN_CONSULTAS`: «Ya usaste las consultas de tu plan este mes.»).
Vitest de cada método (argumentos exactos de la rpc, mapeo, errores) y del mock.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une y lanza R2 (XM3 ‖ XM4 ‖ XM5 ‖ XM6).`
