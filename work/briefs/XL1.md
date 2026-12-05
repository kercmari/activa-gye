# XL1 — IMPLEMENTADOR (haiku) — Agenda: bloque «Pedir a tu nutricionista para este día»
**Reporte:** `work/out/XL1/report.md` (qué hiciste, archivos, gates con números, pendientes).
**Commits:** empiezan con `XL1: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-05-ronda22d-agenda-solicitud.md` (ESTA ronda: textos, props y condiciones EXACTOS; manda) y `docs/superpowers/plans/2026-12-05-ronda22-consultas-solicitudes.md` (contexto de la ronda 22); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md`; `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Animaciones (rondas 19–20):** si animas algo, importa GSAP SOLO desde `src/lib/motion.ts`, respeta reducir movimiento y no cambies portadas ni escenas existentes.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/components/plan/SolicitudDelDia.tsx` (+ `SolicitudDelDia.test.tsx`), `src/components/plan/fechasPlan.ts` (+ su test si existe), `src/pages/plan/AgendaPage.tsx` (+ su test si existe), `src/components/nutricion-solicitud/VitrinaNutricionistas.tsx`, `SolicitarNutricionista.tsx` y sus tests. NADA de `supabase/**`, `src/data/**`, `e2e/**` (XL2). **No hagas `db reset`** ni `supabase test db` (otros usan la base).
**Lee:** el plan de esta ronda ENTERO (manda); `src/pages/plan/AgendaPage.tsx`; `src/components/nutricion-solicitud/*`; `src/components/panel/ProfesionalesTab.tsx` (cómo decide con `getMyCareRequest`); `src/data/types.ts` (`CareRequest`, `sendCareMessage`).

## Qué construir
Lo del plan, con los textos EXACTOS (XL2 escribe la e2e con ellos a la vez). Vitest: con nutricionista aceptado (envía `sendCareMessage(id, 'Para el <fecha larga>: <texto>')` y navega a `/solicitudes/<id>`), con abierta dirigida (igual), sin solicitud y con abierta sin dirigir («Elegir nutricionista» muestra la vitrina y el diálogo trae «Para el …: »), mensaje corto (error exacto), error del servidor (`role="alert"`), carga y error con «Reintentar». En `AgendaPage`: el bloque aparece solo con fase 2 + suscripción activa + día sin plan + día no cerrado + día ≥ hoy (prueba cada condición que lo oculta). `VitrinaNutricionistas`/`SolicitarNutricionista` sin `mensajeInicial` siguen igual (sus tests existentes en verde, sin tocarlos salvo para agregar casos).

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une y revisa.`
