# Ronda 19 (02/12/2026): animaciones (portada, respuesta a acciones, pasos, tarjeta → página).
from pathlib import Path
OUT = Path(__file__).resolve().parents[1] / 'briefs'
PLAN = 'docs/superpowers/plans/2026-12-02-ronda19-animaciones.md'
SK = '/home/kerly/Desktop/proyects/activa-gye/.claude/skills'

COMUN = f'''**Proyecto:** VITGO (antes «Activa GYE»), React 19.3 + TypeScript + Vite + Tailwind v4 + `react-router` 8 (importa SIEMPRE desde `'react-router'`), Supabase. Íconos `lucide-react`. Tests: Vitest + Testing Library con `vi.mock` del repo; e2e Playwright en `e2e/`. GSAP 3.15 + `@gsap/react` YA instalados.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `{PLAN}` (plan: reglas para todas las tareas y TU sección; úsalo tal cual). `git log --oneline -12`.
**Skills (léelas ANTES de escribir código; están fuera del repo, en rutas absolutas):** `{SK}/<skill>/SKILL.md` y las referencias que se indiquen. Siempre: `/home/kerly/.claude/plugins/marketplaces/claude-plugins-official/plugins/frontend-design/skills/frontend-design/SKILL.md` (sección de movimiento: un solo momento llamativo; nada de fade-up en cada sección).
**Base común (ya en main):** importa `gsap`, `useGSAP`, `ScrollTrigger`, `SplitText`, `DUR`, `EASE_ENTER`, `EASE_MOVE`, `GSAP_EASE_ENTER`, `GSAP_EASE_MOVE`, `REDUCED`, `MOTION_OK`, `prefiereMenosMovimiento` SOLO desde `src/lib/motion.ts` (nunca `from 'gsap'` suelto). CSS: `var(--ease-enter)`, `var(--ease-move)`. `src/index.css` ya tiene el bloque global de reducir movimiento. En Vitest `window.matchMedia` es falso y por defecto responde «reducir movimiento» (estado final): para probar movimiento, sobrescríbelo en tu prueba.
**Reglas duras (la dueña):** NO cambies ningún medio ni texto: los videos `public/video/*`, las fotos `public/img/*`, los títulos, los textos, los botones, sus destinos y los `aria-*` quedan iguales; solo cambia CÓMO aparecen. Solo `transform`/`opacity` (color en estados). Nada de `transition: all`. Con reducir movimiento todo queda quieto en su estado final. Sin JS o antes de animar, el contenido es visible (usa `gsap.matchMedia().add(MOTION_OK, …)` y `from`/`fromTo` solo dentro de él). El foco y los clics nunca esperan a una animación. 360 px sin scroll horizontal. Fases: nada que una fase apagada oculte.
**Convenciones:** datos SOLO con `import {{ repo }} from '<ruta>/data'`; UI de `src/components/ui/`; textos en español de Ecuador; bien a 360 y 1280 px.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube. No leas ni imprimas `.env*`. No instales dependencias. NUNCA `supabase start/stop/db reset` (la base es compartida en esta ronda).
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.'''

E2E = ('Para verte en el navegador o correr e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`); '
       'e2e con `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; para VER la animación: '
       f'`node {SK}/web-motion/scripts/record-autoplay.mjs http://127.0.0.1:$E2E_PORT/<ruta> 4 work/out/$ID/rec` y '
       f'`bash {SK}/web-motion/scripts/extract-frames.sh <video.webm> 25 work/out/$ID/frames` (lee algunos cuadros). '
       'Mata tu preview por PID (nunca `pkill -f`). No cambies fases ni datos fuera de tus pruebas.')
FIN = ('\n**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.\n'
       '**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde). Reporta los números.\n')


def impl(id_, titulo, cuerpo, nxt):
    return (f'# {id_} — IMPLEMENTADOR (haiku) — {titulo}\n**Reporte:** `work/out/{id_}/report.md` (qué hiciste, archivos, gates con números, peso del bundle antes/después si cambió, «Pedidos al orquestador», pendientes).\n'
            f'**Commits:** empiezan con `{id_}: `.\n{COMUN}\n\n{cuerpo.replace("$ID", id_)}\n{FIN}\n**Última línea del reporte:** `NEXT: {nxt}`\n')


def rev(id_, titulo, alcance, e2efile, extra_lee=''):
    return f'''# {id_} — REVISOR (opus) — {titulo}
**Reglas:** solo revisar: nunca edites código de la app, nunca commit, nunca push, nunca la nube. Sigue `work/TOKEN-PROTOCOL.md` (regla 3). **Máximo 15 minutos: informe escrito en los primeros 5 y reescrito tras cada paso.**
**Hallazgos:** `work/out/{id_}/report.md`
**Lee:** `{PLAN}`, `work/out/{{XY1,XY2,XY3,XY4,XY5,XY6,XY7}}/report.md` que existan, `work/out/gate-*.txt` y `work/out/{e2efile}` (suite e2e completa ya medida sobre este main: no la repitas). {extra_lee}Commits a revisar: `git log --oneline 5393ccd..HEAD`, `git log -p 5393ccd..HEAD`.
**Skills de revisión:** `{SK}/ui-animation/SKILL.md` + `{SK}/ui-animation/references/review-format.md`; `{SK}/gsap-performance/SKILL.md`; `{SK}/gsap-react/SKILL.md`; `{SK}/web-motion/SKILL.md` (grabar y juzgar cuadros).
**Alcance:** {alcance}
**NO hagas** `db reset`/`start`/`stop` ni la suite e2e completa. Navegador: TU preview en `$E2E_PORT` (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`); grabar: `node {SK}/web-motion/scripts/record-autoplay.mjs <url> <segundos> work/out/{id_}/rec-<nombre>` + `bash {SK}/web-motion/scripts/extract-frames.sh <webm> 25 work/out/{id_}/frames-<nombre>` + `bash {SK}/web-motion/scripts/contact-sheet.sh` (lee su uso); para clics/pestañas usa un script Playwright propio con `recordVideo` en `work/out/{id_}/`. Reducir movimiento: `browser.newContext({{ reducedMotion: 'reduce' }})`. Mátalo por PID. Cuentas: `docs/entrega/CUENTAS-DE-PRUEBA.md`. No cambies `app_settings` fuera de una transacción con rollback; lo que necesite una fase apagada/encendida y no puedas medir, revísalo en el código y anótalo como «revisado en código».
**Intenta romper:** busca pruebas debilitadas (aserciones quitadas, `.first()` de parche, timeouts inflados, `test.skip` nuevos) y medios o textos cambiados (`git diff 5393ccd..HEAD --stat -- public/` debe estar vacío; compara textos visibles).
**Veredicto:** `## Verdict: **SHIP**` o `## Verdict: **DO NOT SHIP**` (inglés, exacto). DO NOT SHIP solo por: algo de «Lo que no debe pasar» del plan; un medio, texto, destino o nombre accesible cambiado; contenido invisible sin JS, con reducir movimiento o si la animación falla; movimiento con reducir movimiento activo; animación en bucle nueva; animar propiedades de layout en algo frecuente; GSAP/ScrollTrigger/SplitText sin limpieza (fugas al cambiar de página); foco o clic que espera una animación; regresión de Pagos, «Suscribirme», «Guía de hoy», Profesionales, Aprobaciones o rondas 11–18; crash o error de consola; gate rojo; e2e rojo por la app o prueba rota; scroll horizontal a 360 px; prueba debilitada. El e2e intermitente conocido `e2e/fase1.spec.ts:49` (cupos) NO bloquea si al correrlo solo pasa. Gusto (curva un poco distinta, 50 ms más) es non-blocking. Luego `BLOCKING` (archivo:línea + cómo reproducir + arreglo sugerido, área `[portada]` `[acciones]` `[pestañas]` `[pasos]` `[transiciones]` `[e2e]`) / `non-blocking` / `no revisado`.
**Última línea:** `NEXT: el orquestador lee {id_}.`
'''


XY1 = impl('XY1', 'portada que se presenta (Inicio, Nutrición, Psicología, Deportes)', f"""**Archivos que son tuyos (solo estos):** nuevo `src/components/layout/Portada.tsx` (+ `Portada.test.tsx`), `src/components/layout/PortadaVideo.tsx`, y SOLO la sección de portada (`{{/* a. Portada … */}}`) de `src/pages/HomePage.tsx`, `src/pages/NutricionPage.tsx`, `src/pages/PsicologiaPage.tsx`, `src/pages/DeportesPage.tsx`, con sus tests existentes. NO toques los pasos de Nutrición (XY4, R2) ni las tarjetas de Deportes (XY5, R2).
**Lee (skills):** `{SK}/gsap-react/SKILL.md`, `{SK}/gsap-timeline/SKILL.md`, `{SK}/gsap-core/SKILL.md` (matchMedia, reduced motion), `{SK}/gsap-plugins/SKILL.md` (sección SplitText: `mask`, `autoSplit`, `onSplit`, `aria`), `{SK}/ui-animation/references/choreography.md`.

## Qué construir
La sección «XY1» del plan, EXACTA. Detalles:
- `Portada` recibe `children` y envuelve: el medio de fondo (marcado `data-portada="medio"`), el `h1` (`data-portada="titulo"`), la frase (`data-portada="texto"`), los botones (`data-portada="acciones"`) y una flecha nueva «bajar» (`data-portada="bajar"`, botón con `aria-label="Bajar"` que hace lo mismo que el botón principal de bajar si existe; si la página no tiene, hace scroll a la sección siguiente). Elige la API (props o `data-*`) que deje cada página casi igual; conserva las clases y alturas actuales.
- Un solo `useGSAP` con `scope` y `gsap.matchMedia().add(MOTION_OK, …)`: timeline total ≤ 1,2 s (medio fade+scale 1.06→1 · `h1` SplitText `type:'lines'`, `mask:'lines'`, `autoSplit:true`, `onSplit` devuelve el tween, tras `document.fonts.ready` · frase · acciones y=12→0 · flecha con rebote 2 veces y se queda quieta). Con reducir movimiento: nada se anima, todo visible.
- El `h1` conserva su nombre accesible exacto (`getByRole('heading', {{ name: '…' }})` sigue pasando en los tests existentes de las 4 páginas). Revisa la opción `aria` de SplitText.
- La flecha «bajar» no debe tapar texto a 360 px.
- Vitest: nombre accesible del `h1`; con reducir movimiento (por defecto) ningún elemento queda con `opacity: 0` en línea; los `src` de los videos y de la foto de Deportes no cambian.
{E2E}""", 'la cadena une y lanza R2 (XY4 ‖ XY5 ‖ XY6).')

XY2 = impl('XY2', 'check del día, racha, recetas y comprobante', f"""**Archivos que son tuyos (solo estos):** `src/components/plan/CheckinCard.tsx`, `src/components/plan/TrialItemRow.tsx`, `src/components/panel/CalendarioTab.tsx`, `src/components/panel/PagosTab.tsx`, `src/pages/plan/SuscribirmePage.tsx`, `src/components/pagos/ComprobanteForm.tsx`, nuevos componentes pequeños en `src/components/motion/` (p. ej. `CheckDibujado.tsx`, `NumeroQueSube.tsx`, `BarraProgreso.tsx`, `Crossfade.tsx`) y los tests de todos ellos. NADA de pestañas, diálogos ni `Button.tsx` (XY3), ni portadas (XY1).
**Lee (skills):** `{SK}/ui-animation/SKILL.md`, `{SK}/ui-animation/references/transition-recipes.md` (Success celebration, Number pop-in, Odometer, Text state swap), `{SK}/ui-animation/references/svg-animation.md` (line drawing), `{SK}/gsap-react/SKILL.md`.

## Qué construir
La sección «XY2» del plan, EXACTA:
- Check que se dibuja (SVG `stroke-dashoffset`, 300 ms) al marcar cumplido y confirmación en el mismo botón; el estado y la llamada al repo no cambian ni esperan.
- Racha: el número sube contando desde el valor anterior (≤ 600 ms) SOLO cuando sube; el texto final es idéntico («Racha: N días seguidos cumplidos.» etc.).
- Barra de recetas bajo «Te quedan X de Y recetas» (`scaleX` 0→X/Y, 500 ms, `transform-origin: left`, `role="progressbar"` con `aria-valuenow/min/max`); sin barra si `quota = 0`. El texto no cambia.
- Comprobante: crossfade 250 ms (`opacity` + `blur(2px)`) entre «pendiente» y «Comprobante enviado / En revisión».
- Todo con reducir movimiento: estado final inmediato.
- Vitest: textos y números finales iguales a los de hoy (los tests existentes siguen pasando sin cambiar sus aserciones); barra con los `aria-*` correctos; sin barra con cupo 0.
{E2E}""", 'la cadena une y lanza R2 (XY4 ‖ XY5 ‖ XY6).')

XY3 = impl('XY3', 'pestañas, diálogos y botones', f"""**Archivos que son tuyos (solo estos):** nuevo `src/components/ui/TabIndicator.tsx` (+ test), `src/pages/panel/MiPanelPage.tsx`, `src/pages/PerfilPage.tsx`, `src/pages/nutri/PacientePage.tsx`, `src/pages/admin/AdminPlantillaPage.tsx` (SOLO la barra de pestañas), `src/components/profile/ConfirmDialog.tsx`, `src/components/ui/Button.tsx`, y sus tests. NADA de `PagosTab`, `CalendarioTab`, `CheckinCard` (XY2) ni portadas (XY1).
**Lee (skills):** `{SK}/ui-animation/SKILL.md`, `{SK}/ui-animation/references/clip-path-techniques.md` (tabs), `{SK}/ui-animation/references/transition-recipes.md` (Modal dialog con `@starting-style`), `{SK}/ui-animation/references/component-patterns.md` (buttons).

## Qué construir
La sección «XY3» del plan, EXACTA:
- `TabIndicator`: subrayado que se desliza con `transform: translateX() scaleX()` (no `left`/`width`) bajo la pestaña activa, 250 ms `var(--ease-move)`; mide con `getBoundingClientRect`/`ResizeObserver`; las cuatro barras de pestañas lo usan; `role="tab"`, `aria-selected`, teclas y destinos iguales.
- `ConfirmDialog`: fondo fade + caja `scale(.96)→1` 200 ms con `@starting-style` (fallback `data-mounted`); salida 150 ms (si no puedes animar la salida sin retrasar el desmontaje ni el foco, deja solo la entrada y anótalo); el foco va a «Cancelar» de inmediato, Escape igual.
- `Button`: `:active` `scale(.97)` (0 ms al presionar, 120 ms al soltar) y `touch-action: manipulation`; no en `disabled`.
- Vitest: teclado entre pestañas, foco del diálogo, Escape; los tests existentes de esas páginas pasan sin cambiar sus aserciones.
{E2E}""", 'la cadena une y lanza R2 (XY4 ‖ XY5 ‖ XY6).')

XY4 = impl('XY4', 'pasos de Nutrición que se dibujan', f"""**Archivos que son tuyos (solo estos):** `src/pages/NutricionPage.tsx` (SOLO la lista de pasos; la portada ya la hizo XY1: no la toques) y `src/pages/NutricionPage.test.tsx`.
**Lee (skills):** `{SK}/gsap-scrolltrigger/SKILL.md`, `{SK}/gsap-react/SKILL.md`, `{SK}/ui-animation/references/scroll-animations.md`, `{SK}/web-motion/SKILL.md` (sección «Scroll-Scrubbed Animation Patterns»).

## Qué construir
La sección «XY4» del plan, EXACTA: línea entre íconos con ScrollTrigger `scrub` y `power2.inOut` (de 25 % a 75 % del bloque), dibujada con `scaleX` (md+) / `scaleY` (móvil) en un elemento decorativo `aria-hidden`; cada ícono `scale .9→1` al llegar. Con 1 paso (fase 2 apagada) no hay línea. Con reducir movimiento: línea completa y quieta. Limpieza con `useGSAP` (los ScrollTriggers se matan al salir de la página). Textos y pasos iguales.
Vitest: con fase 2 apagada sigue habiendo 1 paso y no hay línea; con fase 2, 3 pasos y la línea existe.
{E2E}""", 'la cadena une, corre la e2e completa y las revisiones RY1 ‖ RY2.')

XY5 = impl('XY5', 'tarjeta → página (Deportes y Lugares)', f"""**Archivos que son tuyos (solo estos):** `src/pages/DeportesPage.tsx` (SOLO las tarjetas de deporte; la portada es de XY1), `src/pages/DeportePage.tsx`, `src/components/places/PlaceCard.tsx`, `src/pages/LugarPage.tsx`, nuevo `src/styles/view-transitions.css` importado desde `src/main.tsx` (solo esa línea), y sus tests.
**Lee (skills):** `{SK}/react-view-transitions/SKILL.md` y sus `references/implementation.md`, `references/patterns.md`, `references/css-recipes.md`, `references/troubleshooting.md`.

## Qué construir
La sección «XY5» del plan, EXACTA: `import {{ ViewTransition }} from 'react'` (React 19.3). Elemento compartido `name={{`deporte-${{id}}`}}` en la foto de la tarjeta y en la portada/foto de `DeportePage`; igual `lugar-${{id}}` para `PlaceCard` → `LugarPage`. La navegación debe ocurrir dentro de una Transition para que React active la transición: investiga cómo lo hace `react-router` 8 (busca `viewTransition`, `startTransition`, `unstable_` en `node_modules/react-router/dist`) y elige la forma soportada; documenta en el informe cuál y por qué. Ida y vuelta (atrás) animan; 300–400 ms; resto de la página fade corto. Navegadores sin soporte: navegación igual que hoy. Reducir movimiento: sin animación (CSS `@media (prefers-reduced-motion: reduce)` sobre `::view-transition-*`).
Enlaces, rutas, `aria-label` e imágenes iguales.
{E2E} Comprueba a mano en Chromium que ida y vuelta funcionan y que no hay errores de consola.""", 'la cadena une, corre la e2e completa y las revisiones RY1 ‖ RY2.')

XY6 = impl('XY6', 'e2e de movimiento y reducir movimiento', f"""**Archivos que son tuyos (solo estos):** nuevo `e2e/animaciones.spec.ts`. NADA de `src/**`. Si un e2e existente falla por las animaciones de R1 (p. ej. un clic sobre algo aún en movimiento), NO lo debilites: anótalo en «Pedidos al orquestador» con archivo:línea y la causa.
**Lee:** `e2e/helpers.ts`, `e2e/*.spec.ts` (estilo, cuentas, candado de fases), `docs/entrega/CUENTAS-DE-PRUEBA.md`.

## Qué construir
La sección «XY6» del plan, EXACTA:
- Inicio, Nutrición, Psicología (solo si la fase 3 está encendida en la base local; si no, `test.skip` con motivo explícito, sin cambiar fases) y Deportes: a los 1,5 s el `h1` (por su nombre de hoy) y el botón principal tienen opacidad computada 1.
- `test.use({{ reducedMotion: 'reduce' }})`: el `h1` tiene opacidad 1 desde la primera medición y `transform` `none` (o identidad).
- 360 px: `document.documentElement.scrollWidth <= 360` en las 4 portadas y en `/mi-panel` con un paciente de prueba.
- Los `src` de los videos: `/video/inicio-portada.mp4`, `/video/nutricion-portada.mp4`, `/video/psicologia-portada.mp4` (si la fase 3 está encendida).
{E2E}""", 'la cadena une, corre la e2e completa y las revisiones RY1 ‖ RY2.')

XY7 = impl('XY7', 'arreglos de la revisión', f"""**Archivos que son tuyos:** los que nombren los BLOCKING de `work/out/RY1/report.md` y `work/out/RY2/report.md` (y en la segunda vuelta `work/out/RY3-v1/report.md`), más los «Pedidos al orquestador» de `work/out/XY6/report.md`.
**Lee además:** `work/out/E2E-RY.txt` (y `E2E-RY2.txt` si existe) y las skills que cite cada hallazgo.
Arregla CADA BLOCKING con el cambio mínimo y su prueba, sin cambiar medios ni textos. {E2E}
En el reporte, tabla hallazgo → arreglado (archivo:línea) / no reproducido (evidencia).""", 'la cadena corre la e2e completa y la re-revisión RY3.')

RY1 = rev('RY1', 'código, rendimiento y accesibilidad',
          'formato de `review-format.md` sobre todo el diff:\n- limpieza (`useGSAP` con scope, SplitText y ScrollTrigger revertidos; navega Inicio → Nutrición → Deportes → deporte → atrás y mira consola y `ScrollTrigger.getAll().length`);\n- solo transform/opacity; sin `transition: all`;\n- reducir movimiento en cada pieza (código + medición);\n- foco y teclado (pestañas, diálogo, botones);\n- nombre accesible de los `h1`;\n- peso del bundle: tamaño de `dist/assets/*.js` (y gzip) de este main contra el de `5393ccd` (`git worktree add /tmp/ry1-base 5393ccd`, enlaza `node_modules`, build, mide y luego `git worktree remove --force /tmp/ry1-base`); informa KB antes/después;\n- medios y textos intactos.\nGates y la e2e completa.', 'E2E-RY.txt')
RY2 = rev('RY2', 'pantallas en movimiento',
          'con `web-motion`, a 360 y 1280 (Chromium):\n- portada de Inicio, Nutrición, Deportes (y Psicología si la fase 3 está encendida): graba 4 s desde la carga, contact sheet, juzga staging, timing y curvas (12 principios);\n- paciente de prueba: marcar el día cumplido (check y racha), Mi panel → pestañas, Pagos (barra de recetas), un diálogo de confirmar;\n- Nutrición: baja por los pasos (analyze.sh con scroll);\n- Deportes → un deporte → atrás; Lugares → un lugar → atrás;\n- repite portada y pestañas con reducir movimiento: todo quieto;\n- sin scroll horizontal ni errores de consola.\nGuarda contact sheets y capturas en `work/out/RY2/`.', 'E2E-RY.txt')
RY3 = rev('RY3', 're-revisión tras los arreglos', 'cada BLOCKING de RY1 y RY2: ¿arreglado de verdad? (mide y graba de nuevo lo visual). Gates y la e2e más reciente (`E2E-RY2.txt`) en verde.', 'E2E-RY2.txt', '`work/out/{RY1,RY2,RY3-v1}/report.md` que existan, ')

for k, v in dict(XY1=XY1, XY2=XY2, XY3=XY3, XY4=XY4, XY5=XY5, XY6=XY6, XY7=XY7, RY1=RY1, RY2=RY2, RY3=RY3).items():
    (OUT / f'{k}.md').write_text(v)
print('ok')
