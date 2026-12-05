# XA2 — IMPLEMENTADOR (haiku) — datos TS: tipos, repo, mock, registro y rol
**Reporte:** `work/out/XA2/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XA2: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-04-ronda21-psicologos-citas.md` (DISEÑO + plan con INTERFACES EXACTAS: manda; úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md`; `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Animaciones (rondas 19–20):** si animas algo, importa GSAP SOLO desde `src/lib/motion.ts`, respeta reducir movimiento y no cambies portadas ni escenas existentes.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/data/**` (tipos, supabase, mock, errores) y sus tests; `src/auth/**` (rol `psicologo` en el tipo de rol y en los guardas por rol, alta con `account_type = 'psicologo'`, `specialty` y `years_experience` en `raw_user_meta_data`, sesión con los campos nuevos). Si algo existente deja de compilar por los tipos, cambio mínimo. NADA de `supabase/**` (XA1), `src/pages/**`, `src/components/**`. **No hagas `db reset`** ni `supabase test db` (otros usan la base).
**Lee:** el plan, secciones 1, 6 y **7 (manda)**; `src/data/supabase/care.ts`, `plan.ts`, `account.ts` (patrón de rpc y errores); `src/data/mock/*`; `src/auth/*`.

## Qué construir
- La sección 7 del plan, EXACTA: tipos `Psychologist`, `Appointment`, `AppointmentSummary`, `AppointmentMessage` (con `is_auto`), `AutoApproval`, y cada método del repo (supabase y mock), incluidos `getMyAutoApproval` y `setMyAutoApproval`. Los argumentos de rpc con los nombres de la sección 6 (`p_professional`, `p_kind`, `p_date`, `p_slot`, `p_mode`, `p_message`, `p_id`, `p_approve`, `p_at`, `p_on`, `p_reply`).
- Registro con `account_type 'psicologo'` y perfil con `specialty`, `years_experience`, `bio`.
- El mock aplica las MISMAS reglas que la base: sin suscripción → `SIN_SUSCRIPCION`; fecha fuera de mañana..60 días → `CITA_FECHA`; mensaje fuera de rango → `CITA_MENSAJE`; chat cerrado → `CHAT_CERRADO`; un tercero → `NO_PERMITIDO`; **aprobación automática** (cita aprobada al instante con 09:00/15:00 y mensaje `is_auto`); guarda el preferido.
- Textos de error en español en `errors.ts` para cada código de la sección 6.
- Vitest de cada método (argumentos exactos de la rpc, mapeo, errores) y del mock (incluida la aprobación automática).

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une y lanza R2 (XA3 ‖ XA4 ‖ XA9 ‖ XA5 ‖ XA7).`
