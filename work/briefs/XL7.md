# XL7 — IMPLEMENTADOR (haiku) — arreglos [sql] de la revisión 22e
**Reporte:** `work/out/XL7/report.md` (qué hiciste, archivos, gates con números, pendientes).
**Commits:** empiezan con `XL7: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-05-ronda22e-aprobacion-automatica-solicitudes.md` (ESTA ronda: textos, props y condiciones EXACTOS; manda) y `docs/superpowers/plans/2026-12-05-ronda22-consultas-solicitudes.md` (contexto de la ronda 22); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md`; `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Animaciones (rondas 19–20):** si animas algo, importa GSAP SOLO desde `src/lib/motion.ts`, respeta reducir movimiento y no cambies portadas ni escenas existentes.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos:** los de XL5 (migración 33 y pgTAP 29). **No hagas `db reset`** ni `supabase test db` (otros usan la base).
**Lee:** `work/out/RM12/report.md`, `work/out/RM13/report.md`. Arregla SOLO los `BLOCKING` del área `[sql]`; si no hay, reporta «sin bloqueos de [sql]» y termina. Sin debilitar pruebas. Prueba SQL SIN `db reset` (otra cadena usa la base): `( echo "begin; create extension if not exists pgtap with schema extensions; set local search_path = public, extensions;"; cat <migración>; sed -e "1,/^begin;/d" <pgTAP> | sed "\$d"; echo "rollback;" ) | docker exec -i supabase_db_activa-gye psql -U postgres -v ON_ERROR_STOP=1` (ajusta el `sed` a tu archivo; lo que importa: migración + pruebas en UNA transacción con rollback). Nunca `supabase db reset`, `start`, `stop`, `test db`.

**Tiempo:** máximo 15 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une y revisa.`
