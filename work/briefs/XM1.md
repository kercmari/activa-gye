# XM1 — IMPLEMENTADOR (haiku) — SQL: consultas en los planes y solicitud de nutricionista con hilo
**Reporte:** `work/out/XM1/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XM1: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-05-ronda22-consultas-solicitudes.md` (DISEÑO + plan con INTERFACES EXACTAS: manda; úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md`; `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Animaciones (rondas 19–20):** si animas algo, importa GSAP SOLO desde `src/lib/motion.ts`, respeta reducir movimiento y no cambies portadas ni escenas existentes.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `supabase/migrations/20261205000031_consultas_solicitudes.sql`, `supabase/tests/27_consultas_solicitudes.sql`, y los pgTAP EXISTENTES que esperen el comportamiento viejo (recetas descontadas al entregar, accept de la bolsa) — cambio mínimo, sin debilitar. NADA de `src/**` (XM2).
**Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos.
**Lee:** el plan, secciones **1, 2 y «Lo que no debe pasar» (mandan)**; `supabase/migrations/20261204000029_psicologos_citas.sql` (citas, `notify` sin duplicar, patrón del hilo y de los errores); la ÚLTIMA versión de cada función que redefines (`grep -n "function public.<nombre>" supabase/migrations/*.sql`, la de mayor número manda): la que suma `recipes_left` al aprobar, `deliver_prescription`, `request_appointment`, `respond_appointment`, `cancel_appointment`, `accept_care_request`, `list_open_care_requests`; `20261121000002_fases_ficha_solicitudes.sql` (`care_requests`, índice único de activa).

## Qué construir
Las secciones 1 y 2 del plan, EXACTAS (nombres, firmas, errores, avisos, RLS, grants; `anon` sin nada nuevo). Al redefinir una función, cópiala ENTERA de su última versión y cambia solo lo que pide el plan. pgTAP con: consultas al aprobar, `SIN_CONSULTAS` (también con aprobación automática), devolución al rechazar y al cancelar, recetas sin límite, vitrina, `request_nutritionist` (cada error, actualizar la abierta, insertar), solicitud dirigida fuera de la bolsa ajena, aceptar solo el dirigido, hilo (participantes, admin sí, tercero y otro nutricionista no, chat cerrado), `list_my_threads`, `admin_list_care_requests`, avisos sin duplicar, fase 2 apagada, `anon`.
En el reporte, para XM2: firmas exactas y forma JSON de cada RPC.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une y lanza R2 (XM3 ‖ XM4 ‖ XM5 ‖ XM6).`
