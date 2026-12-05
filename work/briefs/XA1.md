# XA1 — IMPLEMENTADOR (haiku) — SQL: rol psicólogo, citas, chat y aprobación automática
**Reporte:** `work/out/XA1/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XA1: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-04-ronda21-psicologos-citas.md` (DISEÑO + plan con INTERFACES EXACTAS: manda; úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md`; `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Animaciones (rondas 19–20):** si animas algo, importa GSAP SOLO desde `src/lib/motion.ts`, respeta reducir movimiento y no cambies portadas ni escenas existentes.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `supabase/migrations/20261204000029_psicologos_citas.sql`, `supabase/tests/25_psicologos_citas.sql`, `supabase/seed.sql` (SOLO para agregar la cuenta de prueba del psicólogo). NADA de `src/**` (XA2).
**Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos.
**Lee:** el plan, secciones 1, 2, 4, 5b y **6 (manda: nombres, firmas, errores, avisos, RLS, grants)**; `supabase/migrations/20261201000028_profesionales_aprobaciones_fases.sql` (`requested_role`, `nutri_status`, `admin_review_nutri`, columnas congeladas, `notify`, `phase_on`, `is_admin`, errores P0001); `20261201000025_pagos_planes_nutricionista.sql` (suscripción vigente); el trigger de alta de `profiles`; el `check` de `profiles.role`; `supabase/seed.sql` (patrón de las cuentas `nutri@activagye.test`).

## Qué construir
- La sección 6 del plan, EXACTA:
  - rol `psicologo` en el `check`, alta con `account_type = 'psicologo'` solo con `phase_on(3)`, columnas `specialty`, `years_experience`, `bio`;
  - `admin_review_nutri` con la MISMA firma pone `role = requested_role`;
  - `preferred_psychologist`, `auto_approve`, `auto_reply` congeladas para `update` directo (como las de la migración 28);
  - tablas `appointments` y `appointment_messages` (con `event` e `is_auto`), RLS: solo los dos participantes leen; nadie escribe directo; la admin NO lee;
  - todas las RPC de la sección 6 con sus errores, incluida la rama de **aprobación automática** de `request_appointment` (aprobada al instante, `scheduled_at` el día preferido 09:00/15:00 `America/Guayaquil`, mensaje del profesional con `auto_reply`, `event 'aprobada'`, `is_auto true`, avisos a los dos);
  - `set_my_auto_approval` y `my_auto_approval`;
  - avisos `cita` sin duplicar los no leídos de la misma cita;
  - grants: `anon` SOLO `list_psychologists`.
- Seed: cuenta `psicologo@activagye.test`, contraseña `ActivaPsico2026!`, rol `psicologo` aprobado, con especialidad y años, igual que la cuenta del nutricionista (id `00000000-0000-4000-8000-000000000006` si está libre).
- pgTAP: todo lo que pide la sección 6 (bloqueos, privacidad, chat cerrado, límites, fase apagada, `anon`, aprobación automática con la hora correcta e `is_auto`, columnas congeladas).
- En el reporte, para XA2: las firmas exactas y la forma JSON que devuelve cada RPC.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une y lanza R2 (XA3 ‖ XA4 ‖ XA9 ‖ XA5 ‖ XA7).`
