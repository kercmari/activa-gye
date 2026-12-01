# XC1 — IMPLEMENTADOR (haiku) — SQL: nombre del nutricionista real y renovar con el propio
**Reporte:** `work/out/XC1/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XC1: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-01-ronda15-arreglos-pagos.md` y `docs/superpowers/plans/2026-12-01-ronda14-pagos.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md` (manda); `docs/superpowers/specs/2026-11-24-recetas-planes-suscripcion.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `supabase/migrations/20261201000026_arreglos_pagos.sql` y `supabase/tests/22_arreglos_pagos.sql`. NADA de `src/**` (XC2). Nunca edites la 25 (ya está en la nube).
**Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos.
**Lee:** `supabase/migrations/20261201000025_pagos_planes_nutricionista.sql`, `work/out/RB1/report.md` y `work/out/RB2/report.md` (non-blocking).

## Qué construir
Los puntos 1 y 2 del plan, EXACTOS. `my_patient_subscription` y `list_available_nutritionists` mantienen la MISMA forma de salida (columnas y claves): solo cambia de dónde sale el dato. `create or replace` de `mark_invoice_paid` copiada ENTERA de la 25 con el único cambio de `nutritionist_id = null` en la rama sin cupo. Conserva `revoke`/`grant`. pgTAP 22 con los casos del plan.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une, corre la e2e y las revisiones RC1 ‖ RC2.`
