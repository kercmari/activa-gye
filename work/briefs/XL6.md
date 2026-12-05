# XL6 — IMPLEMENTADOR (haiku) — datos y pantallas: is_auto en el chat de solicitudes y texto del interruptor
**Reporte:** `work/out/XL6/report.md` (qué hiciste, archivos, gates con números, pendientes).
**Commits:** empiezan con `XL6: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-05-ronda22e-aprobacion-automatica-solicitudes.md` (ESTA ronda: textos, props y condiciones EXACTOS; manda) y `docs/superpowers/plans/2026-12-05-ronda22-consultas-solicitudes.md` (contexto de la ronda 22); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md`; `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Animaciones (rondas 19–20):** si animas algo, importa GSAP SOLO desde `src/lib/motion.ts`, respeta reducir movimiento y no cambies portadas ni escenas existentes.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/data/types.ts`, `src/data/supabase/**`, `src/data/mock/**` y sus tests (solo lo de `CareMessage`/`requestNutritionist`); `src/components/solicitudes/ChatSolicitud.tsx` y su test; `src/components/citas/AprobacionAutomatica.tsx` y su test. NADA de `supabase/**` (XL5), `src/pages/plan/**`, `src/components/plan/**`, `src/components/nutricion-solicitud/**`, `e2e/**` (otra ronda). **No hagas `db reset`** ni `supabase test db` (otros usan la base).
**Lee:** `docs/superpowers/plans/2026-12-05-ronda22e-aprobacion-automatica-solicitudes.md` sección 2 (manda, textos EXACTOS); `src/components/citas/ChatCita.tsx` (cómo se ve «Respuesta automática» en citas: mismo estilo); `src/data/mock/citas.ts` (cómo el mock aplica la aprobación automática de citas).

**Tiempo:** máximo 15 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une y revisa.`
