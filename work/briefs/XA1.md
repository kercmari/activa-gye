# XA1 — IMPLEMENTADOR (haiku) — SQL: psicólogos, preferido y citas
**Reporte:** `work/out/XA1/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XA1: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-04-ronda21-psicologos-citas.md` (DISEÑO + plan con INTERFACES EXACTAS: manda; úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md`; `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Animaciones (rondas 19–20):** si animas algo, importa GSAP SOLO desde `src/lib/motion.ts`, respeta reducir movimiento y no cambies portadas ni escenas existentes.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `supabase/migrations/20261204000029_psicologos_citas.sql`, `supabase/tests/25_psicologos_citas.sql`, y `supabase/seed.sql` SOLO si necesitas datos de prueba (no lo necesitas para los 6 psicólogos: van en la migración). NADA de `src/**` (XA2).
**Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos.
**Lee:** `supabase/migrations/20261201000028_profesionales_aprobaciones_fases.sql` (patrón de congelar una columna de `profiles`, `notify`, `phase_on`, `is_admin`, errores P0001), `20261201000025_pagos_planes_nutricionista.sql` (suscripción vigente), `src/data/psicologos.ts` (ids y nombres EXACTOS de los 6 perfiles).

## Qué construir
La sección «Base de datos» del plan, EXACTA (nombres, firmas, errores, avisos, RLS, grants: `anon` sin nada). El aviso a admins va a CADA `profiles` con `role = 'admin'`. Fechas en `America/Guayaquil`. Si la sesión del front lee `profiles` por una RPC con lista de columnas, agrega `preferred_psychologist` al final en una versión nueva (drop + create si cambia la forma) y anótalo en el reporte para XA2.
pgTAP con todo lo de «Pruebas pgTAP» del plan.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une y lanza R2 (XA3 ‖ XA4).`
