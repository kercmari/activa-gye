# XS1 — IMPLEMENTADOR (haiku) — Psicología: Empezar en la portada, rótulo legible, tarjetas sin íconos decorativos
**Reporte:** `work/out/XS1/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XS1: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-11-30-ronda12-guia-lateral.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-11-30-ingredientes-y-avance-del-dia-design.md` (secciones 4 y 5 mandan); `docs/superpowers/specs/2026-11-29-inicio-vitalidad-psicologia-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/pages/PsicologiaPage.tsx` y su test, `src/components/psicologia/**` (incluye `PsicologoCard` y su test), `src/data/psicologos.ts`, `e2e/inicio.spec.ts`. NO toques `src/pages/plan/**`, `src/components/guide/**` (XG1), `src/components/layout/**`, `e2e/navegacion.spec.ts`, `docs/**` (XG2), ni `src/pages/HomePage*`.

## Qué construir (sección 5 del diseño)
1. Quita la sección «Empieza hoy». Botón «Empezar» en la portada bajo el subtítulo (mismo estilo que «Comenzar» de `HomePage`), scroll suave a `#psicologos` + `focus()` (el listado con `tabIndex={-1}`); el listado siempre visible. Mantén `PhaseGate` y «← Volver al inicio».
2. Rótulo «Psicología» de la portada legible (blanco o naranja de marca), sin `text-brand-blue` sobre el video.
3. `PsicologoCard`: quita los íconos Camera/AtSign/Globe; añade `redes?` al tipo (exacto del plan) y pinta la fila solo si hay al menos una red, cada una como `<a>` real con `aria-label` «Instagram de <nombre>» etc. (íconos de lucide genéricos: no hay logos de marca). Los datos de demostración NO llevan redes. Tests: sin redes no hay fila ni íconos; con `redes.instagram` hay un enlace con ese href y `target="_blank"`.
4. Tests Vitest de la página (Empezar existe en la portada, no existe «Empieza hoy», 6 tarjetas visibles) y `e2e/inicio.spec.ts` actualizado al flujo nuevo: fase 3 encendida → Psicólogo → video → «Empezar» de la portada → 6 tarjetas (sin debilitar: cambia el paso, no quites aserciones).
Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban; los specs que cambian fases usan el candado de `e2e/helpers.ts`.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une, corre la e2e completa y las revisiones RG1 ‖ RG2.`
