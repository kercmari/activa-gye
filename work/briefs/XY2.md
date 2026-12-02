# XY2 — IMPLEMENTADOR (haiku) — check del día, racha, recetas y comprobante
**Reporte:** `work/out/XY2/report.md` (qué hiciste, archivos, gates con números, peso del bundle antes/después si cambió, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XY2: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19.3 + TypeScript + Vite + Tailwind v4 + `react-router` 8 (importa SIEMPRE desde `'react-router'`), Supabase. Íconos `lucide-react`. Tests: Vitest + Testing Library con `vi.mock` del repo; e2e Playwright en `e2e/`. GSAP 3.15 + `@gsap/react` YA instalados.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-02-ronda19-animaciones.md` (plan: reglas para todas las tareas y TU sección; úsalo tal cual). `git log --oneline -12`.
**Skills (léelas ANTES de escribir código; están fuera del repo, en rutas absolutas):** `/home/kerly/Desktop/proyects/activa-gye/.claude/skills/<skill>/SKILL.md` y las referencias que se indiquen. Siempre: `/home/kerly/.claude/plugins/marketplaces/claude-plugins-official/plugins/frontend-design/skills/frontend-design/SKILL.md` (sección de movimiento: un solo momento llamativo; nada de fade-up en cada sección).
**Base común (ya en main):** importa `gsap`, `useGSAP`, `ScrollTrigger`, `SplitText`, `DUR`, `EASE_ENTER`, `EASE_MOVE`, `GSAP_EASE_ENTER`, `GSAP_EASE_MOVE`, `REDUCED`, `MOTION_OK`, `prefiereMenosMovimiento` SOLO desde `src/lib/motion.ts` (nunca `from 'gsap'` suelto). CSS: `var(--ease-enter)`, `var(--ease-move)`. `src/index.css` ya tiene el bloque global de reducir movimiento. En Vitest `window.matchMedia` es falso y por defecto responde «reducir movimiento» (estado final): para probar movimiento, sobrescríbelo en tu prueba.
**Reglas duras (la dueña):** NO cambies ningún medio ni texto: los videos `public/video/*`, las fotos `public/img/*`, los títulos, los textos, los botones, sus destinos y los `aria-*` quedan iguales; solo cambia CÓMO aparecen. Solo `transform`/`opacity` (color en estados). Nada de `transition: all`. Con reducir movimiento todo queda quieto en su estado final. Sin JS o antes de animar, el contenido es visible (usa `gsap.matchMedia().add(MOTION_OK, …)` y `from`/`fromTo` solo dentro de él). El foco y los clics nunca esperan a una animación. 360 px sin scroll horizontal. Fases: nada que una fase apagada oculte.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; UI de `src/components/ui/`; textos en español de Ecuador; bien a 360 y 1280 px.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube. No leas ni imprimas `.env*`. No instales dependencias. NUNCA `supabase start/stop/db reset` (la base es compartida en esta ronda).
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/components/plan/CheckinCard.tsx`, `src/components/plan/TrialItemRow.tsx`, `src/components/panel/CalendarioTab.tsx`, `src/components/panel/PagosTab.tsx`, `src/pages/plan/SuscribirmePage.tsx`, `src/components/pagos/ComprobanteForm.tsx`, nuevos componentes pequeños en `src/components/motion/` (p. ej. `CheckDibujado.tsx`, `NumeroQueSube.tsx`, `BarraProgreso.tsx`, `Crossfade.tsx`) y los tests de todos ellos. NADA de pestañas, diálogos ni `Button.tsx` (XY3), ni portadas (XY1).
**Lee (skills):** `/home/kerly/Desktop/proyects/activa-gye/.claude/skills/ui-animation/SKILL.md`, `/home/kerly/Desktop/proyects/activa-gye/.claude/skills/ui-animation/references/transition-recipes.md` (Success celebration, Number pop-in, Odometer, Text state swap), `/home/kerly/Desktop/proyects/activa-gye/.claude/skills/ui-animation/references/svg-animation.md` (line drawing), `/home/kerly/Desktop/proyects/activa-gye/.claude/skills/gsap-react/SKILL.md`.

## Qué construir
La sección «XY2» del plan, EXACTA:
- Check que se dibuja (SVG `stroke-dashoffset`, 300 ms) al marcar cumplido y confirmación en el mismo botón; el estado y la llamada al repo no cambian ni esperan.
- Racha: el número sube contando desde el valor anterior (≤ 600 ms) SOLO cuando sube; el texto final es idéntico («Racha: N días seguidos cumplidos.» etc.).
- Barra de recetas bajo «Te quedan X de Y recetas» (`scaleX` 0→X/Y, 500 ms, `transform-origin: left`, `role="progressbar"` con `aria-valuenow/min/max`); sin barra si `quota = 0`. El texto no cambia.
- Comprobante: crossfade 250 ms (`opacity` + `blur(2px)`) entre «pendiente» y «Comprobante enviado / En revisión».
- Todo con reducir movimiento: estado final inmediato.
- Vitest: textos y números finales iguales a los de hoy (los tests existentes siguen pasando sin cambiar sus aserciones); barra con los `aria-*` correctos; sin barra con cupo 0.
Para verte en el navegador o correr e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`); e2e con `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; para VER la animación: `node /home/kerly/Desktop/proyects/activa-gye/.claude/skills/web-motion/scripts/record-autoplay.mjs http://127.0.0.1:$E2E_PORT/<ruta> 4 work/out/XY2/rec` y `bash /home/kerly/Desktop/proyects/activa-gye/.claude/skills/web-motion/scripts/extract-frames.sh <video.webm> 25 work/out/XY2/frames` (lee algunos cuadros). Mata tu preview por PID (nunca `pkill -f`). No cambies fases ni datos fuera de tus pruebas.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une y lanza R2 (XY4 ‖ XY5 ‖ XY6).`
