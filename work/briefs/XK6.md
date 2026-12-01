# XK6 — IMPLEMENTADOR (haiku) — documentación
**Reporte:** `work/out/XK6/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XK6: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-01-ronda18-profesionales-aprobaciones-fases.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md` (manda); `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `FASES.md`, `docs/entrega/**`. NADA más. **No hagas `db reset`**.

## Qué construir
- La pestaña «Profesionales»: cambiar de nutricionista y elegir psicólogo (por WhatsApp, perfiles de demostración) con la suscripción activa.
- El panel «Aprobaciones»: suscripciones y nutricionistas.
- «Fases» solo para la cuenta con permiso de fases. Explica que se da desde la base, que no hay botón y por qué.
- En `CUENTAS-DE-PRUEBA.md`, agrega `admin2@activagye.test`: admin sin Fases, con la misma contraseña de prueba que el admin. Léela del seed; no inventes.
- NUNCA pongas correos reales.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena corre la e2e completa y las revisiones RK1 ‖ RK2.`
