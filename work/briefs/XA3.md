# XA3 — IMPLEMENTADOR (haiku) — paciente: vitrina, AgendarCita, Mis citas, cita con el nutricionista, planes
**Reporte:** `work/out/XA3/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XA3: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-04-ronda21-psicologos-citas.md` (DISEÑO + plan con INTERFACES EXACTAS: manda; úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md`; `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Animaciones (rondas 19–20):** si animas algo, importa GSAP SOLO desde `src/lib/motion.ts`, respeta reducir movimiento y no cambies portadas ni escenas existentes.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/components/psicologia/**` (`PsicologoCard.tsx`, nuevo `AgendarCita.tsx`, nuevo `MisCitas.tsx`) y sus tests; `src/pages/PsicologiaPage.tsx` (SOLO la lista, la franja y la etiqueta de demostración; la portada animada NO se toca) y su test; `src/components/panel/ProfesionalesTab.tsx` (y su test); `src/components/pagos/PlanesYPago.tsx` (SOLO la línea de fase 3) y su test. NADA de `src/App.tsx`, `src/pages/citas/**`, `src/pages/psico/**`, `src/components/citas/**`, `src/components/layout/**` (XA4, XA9), `src/pages/RegistroPage.tsx`, `src/pages/PerfilEditarPage.tsx`, `src/pages/admin/**` (XA5), `src/data/**`, `src/auth/**`, `supabase/**`. **No hagas `db reset`** ni `supabase test db` (otros usan la base).
**Lee:** el plan, secciones **2 y 3 (mandan, con sus textos EXACTOS)** y 7 (repo); `src/components/profile/ConfirmDialog.tsx` (diálogo y foco); `src/components/panel/ProfesionalesTab.tsx` (`suscripcionVigente`, «Tu nutricionista»); `src/auth/AuthContext.tsx`; `src/data/psicologos.ts` (perfiles de demostración).

## Qué construir
- Vitrina: `repo.listPsychologists()`; si viene vacía, los 6 de demostración con «Perfiles de demostración» y «Pronto disponible» deshabilitado (nunca agendan).
- Tarjeta real: los 4 estados de la tabla de la sección 2, «Tu psicólogo», sin WhatsApp ni `wa.me`.
- La franja de `/psicologia` y la línea de `PlanesYPago` solo con fase 3.
- `AgendarCita({ profesional, tipo, onDone })` como en la sección 3; al enviar, `navigate('/citas/' + id)` (la ruta ya existe en main; la página la hace XA4, no la toques).
- En Profesionales: «Agendar cita con tu nutricionista» (fase 2, suscripción vigente, nutricionista asignado) y «Mis citas» (`MisCitas`) con sus estados y «Abrir chat» → `/citas/:id`.
- Con la fase 3 apagada nada de psicólogos; con la fase 2 apagada nada de citas con nutricionista (los tests lo comprueban).
- Vitest: cada estado de la tarjeta, demostración sin agendar, el diálogo (validación, envío y navegación, error, foco/Escape), Mis citas (vacío, lista, estados), la cita con el nutricionista, la franja, la línea de planes con y sin fase 3. Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban; los specs que cambian fases usan el candado de `e2e/helpers.ts`.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une y lanza R3 (XA6 ‖ XA10).`
