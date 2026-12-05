# XL2 — IMPLEMENTADOR (haiku) — e2e: pedir al nutricionista desde el día de la Agenda
**Reporte:** `work/out/XL2/report.md` (qué hiciste, archivos, gates con números, pendientes).
**Commits:** empiezan con `XL2: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-05-ronda22d-agenda-solicitud.md` (ESTA ronda: textos, props y condiciones EXACTOS; manda) y `docs/superpowers/plans/2026-12-05-ronda22-consultas-solicitudes.md` (contexto de la ronda 22); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md`; `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Animaciones (rondas 19–20):** si animas algo, importa GSAP SOLO desde `src/lib/motion.ts`, respeta reducir movimiento y no cambies portadas ni escenas existentes.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `e2e/agenda-solicitud.spec.ts` (nuevo). Si un helper de `e2e/helpers.ts` necesita un cambio mínimo y compatible, anótalo en el reporte en «Pedidos al orquestador» en lugar de hacerlo. NADA de `src/**` (XL1), `supabase/**`.
**Lee:** el plan de esta ronda ENTERO (textos EXACTOS: XL1 los implementa a la vez en otro worktree; en tu worktree todavía NO existen, así que tu spec fallará ahí: es esperado; deja la spec correcta contra el plan y comprueba que compila con `npx tsc --noEmit -p .` o `npx playwright test --list e2e/agenda-solicitud.spec.ts`); `e2e/solicitudes.spec.ts` y `e2e/helpers.ts` (cómo crear paciente suscrito, `pedirNutricionistaDePrueba`, `aceptarSolicitudDe`, fases con `fijarFases` DENTRO de `conCandadoDeFases` en cada test, porque otra spec las restaura en paralelo); `src/pages/plan/AgendaPage.tsx` (ruta `/mi-plan/agenda`, `MonthCalendar` con `aria-label` por día).

## Qué probar (cada test fija fase 2 dentro del candado)
1. Paciente suscrito SIN nutricionista: en `/mi-plan/agenda` elige un día futuro sin plan → ve «Pedir a tu nutricionista para este día» → «Elegir nutricionista» → «Solicitar» en una tarjeta → el mensaje empieza con «Para el » → completa y envía → llega a `/solicitudes/<id>` y el mensaje se ve en el hilo; en `/solicitudes` (menú) aparece la fila.
2. Paciente con nutricionista (aceptado con los helpers) → mismo día → «Mensaje para tu nutricionista» → «Enviar solicitud» → `/solicitudes/<id>` con su mensaje «Para el …»; la nutricionista entra, abre el hilo, responde; el paciente ve la respuesta en `/solicitudes/<id>`.
3. Mensaje corto → «Escribe entre 10 y 1000 caracteres.» y no navega.
4. Sin suscripción activa: el bloque no aparece (sigue el Paywall o lo que había). Día pasado: no aparece.
5. Fase 2 apagada: no aparece.
Sin `test.skip`, sin `.first()` de parche, timeouts razonables. Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban; los specs que cambian fases usan el candado de `e2e/helpers.ts`.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une y revisa.`
