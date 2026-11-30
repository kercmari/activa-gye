# XP2 — IMPLEMENTADOR (haiku) — Psicología en la fase 3 y contacto por WhatsApp
**Reporte:** `work/out/XP2/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XP2: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-11-29-ronda10-fase3.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-11-29-fase3-psicologia-lugares-design.md` (manda; tabla exacta de datos referenciales); `docs/superpowers/specs/2026-11-29-inicio-vitalidad-psicologia-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/lib/whatsapp.ts` (NUEVO) y su test, `src/pages/HomePage.tsx` y su test, `src/pages/PsicologiaPage.tsx` y su test, `src/components/psicologia/**`, `src/App.test.tsx`, `e2e/inicio.spec.ts`, `e2e/navegacion.spec.ts` (solo si una prueba asume Psicología visible con fase 3 apagada), `docs/entrega/FASES.md`, `docs/entrega/PRUEBA-DE-BOTONES.md`. NO toques `supabase/**`, `src/data/**`, `src/pages/admin/**` (XP1) ni lugares (XP3). **No hagas `db reset`** (XP1 usa la base).

## Qué construir
1. `whatsappLink(texto)` exacto del plan + test (codifica tildes, espacios y paréntesis; no lleva número).
2. **HomePage:** la tarjeta «Psicólogo» solo se ve con `usePhase(3)`; con fase 3 apagada «Elige tu servicio» muestra solo Nutricionista (grid de 1 columna centrada, sin hueco) y el subtítulo del h1 no promete psicólogos («Acompañamiento de nutricionistas…»; con fase 3: «…nutricionistas y psicólogos…»). Tests de ambas.
3. **PsicologiaPage:** envuelta en `PhaseGate phase={3}` con salida «Volver al inicio» → `/` (mira cómo lo hace `SuscribirmePage` con la fase 2). Test con fase 3 apagada (candado, sin video) y encendida.
4. **PsicologoCard:** «Contactar +» pasa a `<a href={whatsappLink(`Hola, quiero agendar una cita con ${nombre} (psicólogo/a de VITGO).`)} target="_blank" rel="noopener noreferrer" aria-label={`Contactar a ${nombre} por WhatsApp`}>`. Tests: href empieza con `https://wa.me/?text=` y contiene el nombre codificado; nunca `wa.me/<dígitos>`.
5. **`src/App.test.tsx`:** `/psicologia` con fase 3 encendida muestra el h1; con fase 3 apagada no.
6. **`e2e/inicio.spec.ts`** (lo escribió XN2 en la ronda 9: léelo): con las fases por defecto (3 apagada) en `/` no existe el enlace «Psicólogo: ir a Psicología» y `/psicologia` muestra el candado; con fase 3 encendida (dentro de `conCandadoDeFases` de `e2e/helpers.ts`, dejándola como estaba) el flujo Comenzar → Psicólogo → video → Empezar → 6 tarjetas → el enlace de WhatsApp tiene `href` que empieza con `https://wa.me/?text=` y `target="_blank"` (no lo abras).
7. **Docs:** `FASES.md` fila de Fase 3 suma Psicología y los 300 lugares con datos referenciales; `PRUEBA-DE-BOTONES.md` fila «Contactar (psicólogo) → WhatsApp».
Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban (1 on, 2 off, 3 off); los specs que cambian fases usan el candado de `e2e/helpers.ts`.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une, corre la e2e completa y las revisiones RP1 ‖ RP2.`
