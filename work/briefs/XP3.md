# XP3 — IMPLEMENTADOR (haiku) — nota de dato referencial en los lugares
**Reporte:** `work/out/XP3/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XP3: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-11-29-ronda10-fase3.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-11-29-fase3-psicologia-lugares-design.md` (manda; tabla exacta de datos referenciales); `docs/superpowers/specs/2026-11-29-inicio-vitalidad-psicologia-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/components/places/DatoReferencial.tsx` (NUEVO) y su test, `src/components/places/PlaceCard.tsx`, `src/pages/LugarPage.tsx`, `src/pages/CompararPage.tsx`, `src/pages/admin/AdminDatosLugaresPage.tsx` y sus tests. NO toques `supabase/**`, `src/data/**`, `src/pages/admin/AdminFases*` (XP1), Home/Psicología/e2e/docs (XP2). **No hagas `db reset`** (XP1 usa la base).

## Qué construir
1. `DatoReferencial` exacto del plan: texto pequeño gris con ícono `Info` de lucide, `role="note"`.
2. Donde hoy se muestra precio, horario o servicios de un lugar (solo con fase 3, regla existente: no la cambies), si `place.verified_at === null` aparece `<DatoReferencial />` una vez junto a esos datos: `PlaceCard` (tarjeta de lista), `LugarPage` (ficha), `CompararPage` (una vez por columna/lugar). Con fase 3 apagada no aparece nada nuevo. Tests: con `verified_at` nulo se ve la nota; con fecha no; con fase 3 apagada no.
3. **Admin → Datos de lugares:** al guardar un lugar (`repo.adminSavePlace`) envía `verified_at: new Date().toISOString()` para que deje de ser referencial; test que lo comprueba. Si `adminSavePlace` no envía `verified_at`, anótalo en «Pedidos al orquestador» con archivo:línea (el mapeo está en `src/data/supabase/catalog.ts`, que no es tuyo).
Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban (1 on, 2 off, 3 off); los specs que cambian fases usan el candado de `e2e/helpers.ts`.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une, corre la e2e completa y las revisiones RP1 ‖ RP2.`
