# XA5 — IMPLEMENTADOR (haiku) — registro «Soy psicólogo», perfil del profesional y Aprobaciones
**Reporte:** `work/out/XA5/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XA5: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-04-ronda21-psicologos-citas.md` (DISEÑO + plan con INTERFACES EXACTAS: manda; úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md`; `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Animaciones (rondas 19–20):** si animas algo, importa GSAP SOLO desde `src/lib/motion.ts`, respeta reducir movimiento y no cambies portadas ni escenas existentes.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/pages/RegistroPage.tsx` y su test; `src/pages/PerfilEditarPage.tsx` y su test; `src/pages/admin/AdminAprobacionesPage.tsx` y su test; componentes nuevos en `src/components/profile/` o `src/components/admin/` que solo uses tú (p. ej. `CamposProfesional.tsx`, `FilaProfesionalPendiente.tsx`) y sus tests. NADA de `src/App.tsx`, `src/components/layout/**`, `src/pages/citas/**`, `src/pages/psico/**`, `src/pages/nutri/**`, `src/components/citas/**` (XA4, XA9), `src/components/psicologia/**`, `src/components/panel/**` (XA3), `src/data/**`, `src/auth/**`, `supabase/**`. **No hagas `db reset`** ni `supabase test db` (otros usan la base).
**Lee:** el plan, sección **1 (manda, con sus textos EXACTOS)** y 7 (repo y registro); `src/pages/RegistroPage.tsx` (opción «Soy nutricionista» de hoy y `?tipo=`); `src/pages/admin/AdminAprobacionesPage.tsx`.

## Qué construir
- Registro: tercera opción «Soy psicólogo» solo con la fase 3, con su texto, «Especialidad» (3..80, obligatorio) y «Años de experiencia» (0..60); `?tipo=psicologo` la abre; el registro de paciente y de nutricionista no cambia.
- Perfil → Editar: «Especialidad» y «Años de experiencia» si el rol es psicólogo; «Sobre mí» (bio ≤300) si es psicólogo o nutricionista; nada nuevo para pacientes ni admin.
- Aprobaciones: «Nutricionistas por aprobar» → «Profesionales por aprobar», con el rol pedido («Nutricionista»/«Psicólogo») y la especialidad; botones y contador iguales.
- Vitest: la opción con y sin fase 3, validaciones, `?tipo=psicologo`, el alta llama al repo con `account_type 'psicologo'` y los campos; los campos de perfil por rol; Aprobaciones con los dos roles. Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban; los specs que cambian fases usan el candado de `e2e/helpers.ts`.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une y lanza R3 (XA6 ‖ XA10).`
