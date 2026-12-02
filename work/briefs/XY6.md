# XY6 — IMPLEMENTADOR (haiku) — e2e de movimiento y reducir movimiento
**Reporte:** `work/out/XY6/report.md` (qué hiciste, archivos, gates con números, peso del bundle antes/después si cambió, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XY6: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19.3 + TypeScript + Vite + Tailwind v4 + `react-router` 8 (importa SIEMPRE desde `'react-router'`), Supabase. Íconos `lucide-react`. Tests: Vitest + Testing Library con `vi.mock` del repo; e2e Playwright en `e2e/`. GSAP 3.15 + `@gsap/react` YA instalados.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-02-ronda19-animaciones.md` (plan: reglas para todas las tareas y TU sección; úsalo tal cual). `git log --oneline -12`.
**Skills (léelas ANTES de escribir código; están fuera del repo, en rutas absolutas):** `/home/kerly/Desktop/proyects/activa-gye/.claude/skills/<skill>/SKILL.md` y las referencias que se indiquen. Siempre: `/home/kerly/.claude/plugins/marketplaces/claude-plugins-official/plugins/frontend-design/skills/frontend-design/SKILL.md` (sección de movimiento: un solo momento llamativo; nada de fade-up en cada sección).
**Base común (ya en main):** importa `gsap`, `useGSAP`, `ScrollTrigger`, `SplitText`, `DUR`, `EASE_ENTER`, `EASE_MOVE`, `GSAP_EASE_ENTER`, `GSAP_EASE_MOVE`, `REDUCED`, `MOTION_OK`, `prefiereMenosMovimiento` SOLO desde `src/lib/motion.ts` (nunca `from 'gsap'` suelto). CSS: `var(--ease-enter)`, `var(--ease-move)`. `src/index.css` ya tiene el bloque global de reducir movimiento. En Vitest `window.matchMedia` es falso y por defecto responde «reducir movimiento» (estado final): para probar movimiento, sobrescríbelo en tu prueba.
**Reglas duras (la dueña):** NO cambies ningún medio ni texto: los videos `public/video/*`, las fotos `public/img/*`, los títulos, los textos, los botones, sus destinos y los `aria-*` quedan iguales; solo cambia CÓMO aparecen. Solo `transform`/`opacity` (color en estados). Nada de `transition: all`. Con reducir movimiento todo queda quieto en su estado final. Sin JS o antes de animar, el contenido es visible (usa `gsap.matchMedia().add(MOTION_OK, …)` y `from`/`fromTo` solo dentro de él). El foco y los clics nunca esperan a una animación. 360 px sin scroll horizontal. Fases: nada que una fase apagada oculte.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; UI de `src/components/ui/`; textos en español de Ecuador; bien a 360 y 1280 px.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube. No leas ni imprimas `.env*`. No instales dependencias. NUNCA `supabase start/stop/db reset` (la base es compartida en esta ronda).
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** nuevo `e2e/animaciones.spec.ts`. NADA de `src/**`. Si un e2e existente falla por las animaciones de R1 (p. ej. un clic sobre algo aún en movimiento), NO lo debilites: anótalo en «Pedidos al orquestador» con archivo:línea y la causa.
**Lee:** `e2e/helpers.ts`, `e2e/*.spec.ts` (estilo, cuentas, candado de fases), `docs/entrega/CUENTAS-DE-PRUEBA.md`.

## Qué construir
La sección «XY6» del plan, EXACTA:
- Inicio, Nutrición, Psicología (solo si la fase 3 está encendida en la base local; si no, `test.skip` con motivo explícito, sin cambiar fases) y Deportes: a los 1,5 s el `h1` (por su nombre de hoy) y el botón principal tienen opacidad computada 1.
- `test.use({ reducedMotion: 'reduce' })`: el `h1` tiene opacidad 1 desde la primera medición y `transform` `none` (o identidad).
- 360 px: `document.documentElement.scrollWidth <= 360` en las 4 portadas y en `/mi-panel` con un paciente de prueba.
- Los `src` de los videos: `/video/inicio-portada.mp4`, `/video/nutricion-portada.mp4`, `/video/psicologia-portada.mp4` (si la fase 3 está encendida).
Para verte en el navegador o correr e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`); e2e con `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; para VER la animación: `node /home/kerly/Desktop/proyects/activa-gye/.claude/skills/web-motion/scripts/record-autoplay.mjs http://127.0.0.1:$E2E_PORT/<ruta> 4 work/out/XY6/rec` y `bash /home/kerly/Desktop/proyects/activa-gye/.claude/skills/web-motion/scripts/extract-frames.sh <video.webm> 25 work/out/XY6/frames` (lee algunos cuadros). Mata tu preview por PID (nunca `pkill -f`). No cambies fases ni datos fuera de tus pruebas.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une, corre la e2e completa y las revisiones RY1 ‖ RY2.`
