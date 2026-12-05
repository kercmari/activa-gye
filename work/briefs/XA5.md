# XA5 — IMPLEMENTADOR (haiku) — e2e: psicólogos y citas
**Reporte:** `work/out/XA5/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XA5: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-04-ronda21-psicologos-citas.md` (DISEÑO + plan con INTERFACES EXACTAS: manda; úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md`; `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Animaciones (rondas 19–20):** si animas algo, importa GSAP SOLO desde `src/lib/motion.ts`, respeta reducir movimiento y no cambies portadas ni escenas existentes.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** nuevo `e2e/psicologos-citas.spec.ts`; y los e2e existentes que esperen el botón «Contactar» de WhatsApp en la tarjeta de psicólogo (cambio mínimo al estado nuevo, sin debilitar). **No hagas `db reset`** (la cadena ya aplicó la migración 29).
**Lee:** `docs/entrega/CUENTAS-DE-PRUEBA.md`, `e2e/helpers.ts` (`fijarFases`, `conCandadoDeFases`, `ingresar`, `registrar`), `e2e/pagos.spec.ts` y `e2e/aprobaciones.spec.ts` (cómo un paciente queda suscrito y el admin aprueba).

## Qué construir
Con la fase 3 encendida (candado de helpers; déjala como estaba):
1. Visitante en `/psicologia`: ve perfiles, cada tarjeta con «Suscríbete para agendar» que lleva a `/registro?tipo=paciente`; no hay enlace `wa.me`.
2. Paciente sin suscripción: «Suscribirme» → `/mi-panel?tab=pagos`.
3. Paciente suscrito (aprobado por admin como en `aprobaciones.spec.ts`): «Agendar cita» → pide una cita → «Solicitud enviada…» → «Tu psicólogo» en esa tarjeta → aparece en Mis citas como Pendiente.
4. Admin → Aprobaciones → «Citas por confirmar» → Confirmar → el paciente la ve «Confirmada · …» y tiene un aviso.
5. El paciente cancela otra cita pendiente.
6. Con la fase 3 apagada: `/psicologia` no muestra psicólogos ni citas (PhaseGate), Profesionales sin sección de psicólogos.
Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban; los specs que cambian fases usan el candado de `e2e/helpers.ts`.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena corre la e2e completa y las revisiones RA1 ‖ RA2.`
