# XC2 — IMPLEMENTADOR (haiku) — mock igual a la base y Pagos con el nombre real
**Reporte:** `work/out/XC2/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XC2: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-01-ronda15-arreglos-pagos.md` y `docs/superpowers/plans/2026-12-01-ronda14-pagos.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md` (manda); `docs/superpowers/specs/2026-11-24-recetas-planes-suscripcion.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/data/mock/**` y sus tests, `src/components/panel/PagosTab.test.tsx`. Cambia `src/components/panel/PagosTab.tsx` solo si hace falta (hoy ya muestra «por asignar» con null). NADA de `supabase/**` (XC1). **No hagas `db reset`**.
**Lee:** `work/out/RB1/report.md` (non-blocking de datos), `src/data/mock/recetas.ts`.

## Qué construir
Mock con el mismo comportamiento que la base tras el plan:
- `getMyPatientSubscription` con la suscripción activa: nombre de la `care` aceptada del paciente o null; con la pendiente: el elegido.
- Al aprobar sin cupo, `nutritionist_id` pasa a null.
- `listAvailableNutritionists` excluye la aceptada del propio paciente al contar el cupo; `nutriConCupo` usado en `choosePatientPlan` también.
- Concepto «<plan> – 1 mes».
- `FASE_NO_ACTIVA` en `choosePatientPlan`/`listAvailableNutritionists` con la fase 2 apagada.

Vitest:
- cada punto en el mock;
- en PagosTab, un plan activo con `nutritionist_name: null` muestra «Nutricionista: por asignar» y con nombre muestra el nombre.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une, corre la e2e y las revisiones RC1 ‖ RC2.`
