# XA7 — IMPLEMENTADOR (haiku) — documentación
**Reporte:** `work/out/XA7/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XA7: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-04-ronda21-psicologos-citas.md` (DISEÑO + plan con INTERFACES EXACTAS: manda; úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md`; `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Animaciones (rondas 19–20):** si animas algo, importa GSAP SOLO desde `src/lib/motion.ts`, respeta reducir movimiento y no cambies portadas ni escenas existentes.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `FASES.md`, `docs/entrega/**`. NADA más. **No hagas `db reset`** ni `supabase test db` (otros usan la base).

## Qué construir
- `FASES.md`: fase 3 con psicólogos con cuenta propia (registro «Soy psicólogo», aprobación en Aprobaciones, panel `/psico`), vitrina abierta y acciones solo con suscripción vigente (cualquier plan pagado); fase 2 con citas con el nutricionista asignado.
- Citas: el paciente pide (día, franja, modalidad, mensaje); el profesional aprueba con hora y mensaje o rechaza con mensaje; chat por cita (no es tiempo real: se actualiza al abrir, al volver a la pestaña o con «Actualizar»); avisos; «Mis citas»; la administración NO lee los chats.
- **Aprobación automática:** qué hace, dónde se activa, que es una regla fija (no IA, no bot, no tiempo real).
- (Corres a la vez que las pantallas: documenta el plan, no el código.)
- `docs/entrega/CUENTAS-DE-PRUEBA.md`: la cuenta `psicologo@activagye.test` de la base LOCAL (lee la contraseña de `supabase/seed.sql`).
- Manual corto para la administración: aprobar psicólogos.
- NUNCA pongas correos reales.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une y lanza R3 (XA6 ‖ XA10).`
