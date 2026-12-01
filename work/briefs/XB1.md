# XB1 — IMPLEMENTADOR (haiku) — SQL: planes, nutricionista elegido, comprobante y asignación al aprobar
**Reporte:** `work/out/XB1/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XB1: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-01-ronda14-pagos.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md` (manda); `docs/superpowers/specs/2026-11-24-recetas-planes-suscripcion.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `supabase/migrations/20261201000025_pagos_planes_nutricionista.sql` y `supabase/tests/21_pagos_planes_nutricionista.sql`. Si necesitas un segundo nutricionista (p. ej. uno lleno), créalo DENTRO del pgTAP (no toques `seed.sql`). NADA de `src/**` (XB2).
**Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos.
Lee `supabase/migrations/20261124000012_planes_suscripcion_correo.sql` (choose_patient_plan, mark_invoice_paid, accept_care_request, nutri_patient_quota, my_patient_subscription), `20261129000020_comprobante_admin.sql`, `20261122000010_registro_rol_foto.sql` (bucket avatars: patrón de storage) y `src/data/supabase/plan.ts`, `account.ts`, `care.ts`.

## Qué construir (sección «SQL» del plan, exacta)
Todo lo de la sección SQL del plan: planes por nombre (idempotente), columnas, bucket `comprobantes` + políticas, `list_available_nutritionists`, `choose_patient_plan(p_plan, p_nutri default null)` (drop del de un argumento), `report_subscription_receipt`, `mark_invoice_paid` con asignación directa (candado por nutricionista, una sola aceptada, sin cupo → abierta como hoy), `my_patient_subscription` y `admin_subscriptions_overview` con las columnas nuevas. Copia cada función ENTERA de su ÚLTIMA versión (busca con `grep -n "function public.<nombre>" supabase/migrations/*.sql`) y cambia solo lo pedido: no pierdas comprobaciones de fase, rol, `revoke`/`grant`. Si existe la tabla `notifications`, avisa al paciente y al nutricionista al asignar siguiendo el patrón de las notificaciones existentes; si no hay patrón claro, no lo hagas y anótalo.
pgTAP 21: lo que lista el plan, más que `choose_patient_plan(plan)` con un solo argumento sigue funcionando (`nutritionist_id` null) y que `anon` no ejecuta ninguna RPC nueva.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une y lanza R2 (XB3 ‖ XB4).`
