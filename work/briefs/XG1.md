# XG1 — IMPLEMENTADOR (haiku) — columna «Consejos de esta semana» en Hoy y Agenda
**Reporte:** `work/out/XG1/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XG1: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-11-30-ronda12-guia-lateral.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-11-30-ingredientes-y-avance-del-dia-design.md` (secciones 4 y 5 mandan); `docs/superpowers/specs/2026-11-29-inicio-vitalidad-psicologia-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/components/guide/guideModel.ts` (solo añadir `consejosDeLaSemana`) y su test, `src/components/guide/GuiaSemanal.tsx` (NUEVO) y su test, `src/pages/plan/HoyPage.tsx`, `src/pages/plan/AgendaPage.tsx` y sus tests (solo el layout de 2 columnas y el `<GuiaSemanal />`; no cambies lo que hizo la ronda 11). NO toques `src/components/layout/**`, `e2e/**`, `docs/**` (XG2), ni `supabase/**`.

## Qué construir (sección 4 del diseño)
1. `consejosDeLaSemana` exacto del plan + tests (semana 0 → 3 primeras; semana 4 con 12 entradas → vuelve a empezar; total 2 → 2 sin repetir; ignora no publicadas).
2. `GuiaSemanal`: tarjetas compactas (ícono de categoría con `categoryIcon`, título, resumen, botón «Ver consejo» con `aria-expanded` que despliega Sí / Evita / Pasos), pie «Ver toda la guía» (`Link` a `/guia`) y rótulo «Contenido general; no reemplaza a tu nutricionista.». Cargando / error + «Reintentar» / 0 entradas → `null`. Tests de cada estado.
3. Hoy y Agenda: contenedor `lg:grid lg:grid-cols-3 lg:gap-8` con el contenido actual en `lg:col-span-2` y `<GuiaSemanal semana={...} />` en la tercera columna (`lg:sticky lg:top-24 self-start`); en móvil debajo. Semana = `Math.max(0, Math.floor((días entre trial.started_on y trial.today) / 7))`, 0 sin semana; usa la misma función en las dos páginas (ponla en `guideModel.ts` como `semanaDelPlan(startedOn: string | null, today: string): number` con test). Sin scroll horizontal a 360 px.
Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban; los specs que cambian fases usan el candado de `e2e/helpers.ts`.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une, corre la e2e completa y las revisiones RG1 ‖ RG2.`
