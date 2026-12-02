# Ronda 20 (02/12/2026): Inicio con impacto — apertura de cine (A) y el video se convierte en la página (B).
from pathlib import Path
OUT = Path(__file__).resolve().parents[1] / 'briefs'
PLAN = 'docs/superpowers/plans/2026-12-02-ronda20-inicio-escena.md'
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
**Lee:** `{PLAN}`, `work/out/{{XZ1,XZ2,XZ3,XZ4}}/report.md` que existan, `work/out/gate-*.txt` y `work/out/{e2efile}` (suite e2e completa ya medida sobre este main: no la repitas). {extra_lee}Commits a revisar: `git log --oneline b151bec..HEAD`, `git log -p b151bec..HEAD`.
**Skills de revisión:** `{SK}/ui-animation/SKILL.md` + `{SK}/ui-animation/references/review-format.md`; `{SK}/gsap-performance/SKILL.md`; `{SK}/gsap-react/SKILL.md`; `{SK}/web-motion/SKILL.md` (grabar y juzgar cuadros).
**Alcance:** {alcance}
**NO hagas** `db reset`/`start`/`stop` ni la suite e2e completa. Navegador: TU preview en `$E2E_PORT` (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`); grabar: `node {SK}/web-motion/scripts/record-autoplay.mjs <url> <segundos> work/out/{id_}/rec-<nombre>` + `bash {SK}/web-motion/scripts/extract-frames.sh <webm> 25 work/out/{id_}/frames-<nombre>` + `bash {SK}/web-motion/scripts/contact-sheet.sh` (lee su uso); para clics/pestañas usa un script Playwright propio con `recordVideo` en `work/out/{id_}/`. Reducir movimiento: `browser.newContext({{ reducedMotion: 'reduce' }})`. Mátalo por PID. Cuentas: `docs/entrega/CUENTAS-DE-PRUEBA.md`. No cambies `app_settings` fuera de una transacción con rollback; lo que necesite una fase apagada/encendida y no puedas medir, revísalo en el código y anótalo como «revisado en código».
**Intenta romper:** busca pruebas debilitadas (aserciones quitadas, `.first()` de parche, timeouts inflados, `test.skip` nuevos) y medios o textos cambiados (`git diff b151bec..HEAD --stat -- public/` debe estar vacío; compara textos visibles).
**Veredicto:** `## Verdict: **SHIP**` o `## Verdict: **DO NOT SHIP**` (inglés, exacto). DO NOT SHIP solo por: algo de «Lo que no debe pasar» del plan; un medio, texto, destino o nombre accesible cambiado; contenido invisible sin JS, con reducir movimiento o si la animación falla; movimiento con reducir movimiento activo; animación en bucle nueva; animar propiedades de layout en algo frecuente; GSAP/ScrollTrigger/SplitText sin limpieza (fugas al cambiar de página); foco o clic que espera una animación; regresión de la ronda 19 (otras portadas, pestañas, check, pasos, tarjeta → página) o de Pagos, «Suscribirme», «Guía de hoy», Profesionales, Aprobaciones; pin que deja espacio en blanco o tapa contenido; Inicio distinto del de hoy con reducir movimiento; crash o error de consola; gate rojo; e2e rojo por la app o prueba rota; scroll horizontal a 360 px; prueba debilitada. El e2e intermitente conocido `e2e/fase1.spec.ts:49` (cupos) NO bloquea si al correrlo solo pasa. Gusto (curva un poco distinta, 50 ms más) es non-blocking. Luego `BLOCKING` (archivo:línea + cómo reproducir + arreglo sugerido, área `[apertura]` `[escena]` `[e2e]`) / `non-blocking` / `no revisado`.
**Última línea:** `NEXT: el orquestador lee {id_}.`
'''



XZ1 = impl('XZ1', 'A: apertura de cine en Portada (+ wrappers marco y texto)', f"""**Archivos que son tuyos (solo estos):** `src/components/layout/Portada.tsx` y `src/components/layout/Portada.test.tsx`. NADA de `HomePage.tsx` ni `src/components/home/**` (XZ2), ni `e2e/**` (XZ3).
**Lee (skills):** `{SK}/gsap-timeline/SKILL.md`, `{SK}/gsap-react/SKILL.md`, `{SK}/gsap-core/SKILL.md`, `{SK}/ui-animation/references/clip-path-techniques.md`, `{SK}/ui-animation/references/choreography.md`, `{SK}/web-motion/SKILL.md` (Staging, Timing, Slow in/out).

## Qué construir
Secciones «A — Apertura de cine» e «Interfaces» del plan, EXACTAS:
- Prop `apertura?: boolean` (default `false`). Con `false`, la entrada de la ronda 19 queda IDÉNTICA (sus tests pasan sin cambiar aserciones).
- Wrappers nuevos SIEMPRE presentes: `data-escena="marco"` (envuelve `data-portada="medio"` y el velo; `absolute inset-0`, sin efecto visual propio) y `data-escena="texto"` (envuelve `children`). Clases y alturas de las 4 portadas iguales.
- Con `apertura`: un timeline (franja `clip-path inset(47% 0 47% 0)` → `inset(0% 0 0% 0)` ≈1,1 s `power4.inOut` + `scale 1.15→1` en el medio; título por líneas desde la mitad; frase, botones, flecha; total ≤ 1,8 s). Saltar al final con scroll (`wheel`/`touchmove`), tecla o clic (`progress(1)`), quitando los listeners al terminar o al desmontar (usa `contextSafe`). Todo dentro de `gsap.matchMedia().add(MOTION_OK, …)`.
- Al terminar la apertura, el medio queda sin `clip-path` inline (`clearProps`) para que XZ2 pueda animar el marco.
- Vitest: con reducir movimiento (por defecto) los wrappers existen y nada queda oculto; con `apertura={{false}}` mismo comportamiento de antes; mock de `matchMedia` sin reducir movimiento → se crea el timeline y el listener de salto se quita al desmontar.
{E2E}""", 'la cadena une, corre la e2e completa y las revisiones RZ1 ‖ RZ2.')

XZ2 = impl('XZ2', 'B: el video se convierte en la página (EscenaInicio + HomePage)', f"""**Archivos que son tuyos (solo estos):** nuevo `src/components/home/EscenaInicio.tsx` (+ `EscenaInicio.test.tsx`), `src/pages/HomePage.tsx` y `src/pages/HomePage.test.tsx`. NADA de `Portada.tsx` (XZ1: crea `data-escena="marco"` y `"texto"` y la prop `apertura`; tú pasas `apertura` y buscas los wrappers sin fallar si aún no existen), ni `e2e/**` (XZ3).
**Lee (skills):** `{SK}/gsap-scrolltrigger/SKILL.md` (pin, scrub, matchMedia, refresh, cleanup), `{SK}/gsap-react/SKILL.md`, `{SK}/gsap-performance/SKILL.md`, `{SK}/web-motion/SKILL.md` (Scroll-Scrubbed Animation Patterns, Animation Safety Rules), `{SK}/ui-animation/references/scroll-animations.md`, `{SK}/ui-animation/references/clip-path-techniques.md`.

## Qué construir
Secciones «B — El video se convierte en la página», «Reglas de la escena» e «Interfaces» del plan, EXACTAS:
- `EscenaInicio` recibe `children` (la portada y la sección de servicios), pone `data-escena="escena"` en su raíz y crea UN `useGSAP` con `scope` y `gsap.matchMedia()` con las dos queries del plan (md+ con pin; móvil sin pin). Con reducir movimiento: nada.
- `HomePage`: `apertura` en `Portada`; envuelve portada + servicios en `<EscenaInicio>`; `data-escena="servicios"` en `#servicios` y `data-escena="tarjeta"` en cada `Link`. Textos, destinos, `aria-label`, orden del DOM, la nota final: IGUALES.
- El pin no debe dejar espacio en blanco al volver a Inicio ni romper `scrollIntoView` a `#servicios` («Comenzar» y la flecha llevan al final de la escena).
- Si `data-escena="marco"`/`"texto"` no existen (antes de unir XZ1), la escena no falla (sale sin animar).
- Vitest: estructura y textos iguales; tarjetas con `data-escena`; con reducir movimiento no se crea ningún ScrollTrigger (mock).
{E2E}""", 'la cadena une, corre la e2e completa y las revisiones RZ1 ‖ RZ2.')

XZ3 = impl('XZ3', 'e2e de la escena de Inicio', f"""**Archivos que son tuyos (solo estos):** nuevo `e2e/inicio-escena.spec.ts`. NADA de `src/**`. Trabajas en paralelo con XZ1/XZ2: escribe contra las INTERFACES del plan (`data-escena=…`, prop `apertura`). Tus pruebas fallarán en tu worktree hasta la unión: está bien; verifica con `--list` que compilan y corre las que no dependen de la escena (reducir movimiento, 360 px, teclado) para validar selectores. Si algo de la e2e existente falla en tu árbol, anótalo en «Pedidos al orquestador».
**Lee:** `e2e/helpers.ts`, `e2e/animaciones.spec.ts` (estilo de la ronda 19), `{SK}/web-motion/SKILL.md` (cómo medir scroll).

## Qué construir
La sección «e2e (XZ3)» del plan, EXACTA. Mide con `getComputedStyle` (clip-path, opacity), `window.scrollTo` + `waitForTimeout` corto para el scrub, `document.documentElement.scrollHeight`. Sin `.first()` de parche ni timeouts inflados (máximo 2,5 s por espera).
{E2E}""", 'la cadena une, corre la e2e completa y las revisiones RZ1 ‖ RZ2.')

XZ4 = impl('XZ4', 'arreglos de la revisión', f"""**Archivos que son tuyos:** los que nombren los BLOCKING de `work/out/RZ1/report.md` y `work/out/RZ2/report.md` (y en la segunda vuelta `work/out/RZ3-v1/report.md`), más los «Pedidos al orquestador» de `work/out/XZ3/report.md`.
**Lee además:** `work/out/E2E-RZ.txt` (y `E2E-RZ2.txt` si existe) y las skills que cite cada hallazgo.
Arregla CADA BLOCKING con el cambio mínimo y su prueba, sin cambiar medios ni textos. {E2E}
En el reporte, tabla hallazgo → arreglado (archivo:línea) / no reproducido (evidencia).""", 'la cadena corre la e2e completa y la re-revisión RZ3.')

RZ1 = rev('RZ1', 'código, limpieza, rendimiento y accesibilidad',
          'formato de `review-format.md` sobre el diff:\n- limpieza: Inicio → Nutrición → Inicio ×3 a 1280 y 360: `ScrollTrigger.getAll().length` estable, sin `pin-spacer` huérfano, `scrollHeight` igual en cada vuelta, sin errores de consola;\n- apertura: se salta con scroll/tecla/clic y sus listeners se quitan;\n- reducir movimiento: Inicio idéntico al de hoy (mide `scrollHeight` y capturas contra `b151bec` con un worktree en /tmp que borras al final);\n- clip-path solo en marco y franja; resto transform/opacity; sin layout thrash (rendimiento en Chromium con `page.tracing` o FPS aproximado durante el scroll);\n- teclado y foco; nombres accesibles; tarjetas clicables en cualquier punto;\n- otras portadas de la ronda 19 sin cambios (Nutrición, Psicología, Deportes).\nGates y la e2e completa.', 'E2E-RZ.txt')
RZ2 = rev('RZ2', 'la escena en movimiento',
          'con `web-motion`:\n- apertura: `record-autoplay.mjs` 3 s en `/` a 1280 y 360, contact sheet, juzga staging/timing/curvas (¿impacta? ¿se siente de cine o lenta?);\n- escena: `analyze.sh http://127.0.0.1:$E2E_PORT/ <scrollPx> <pasos>` a 1280 (pin) y a 360 (sin pin), contact sheet; juzga si el video «se convierte en la página», si las tarjetas «suben desde detrás», saltos, parpadeos, huecos blancos, texto cortado;\n- con reducir movimiento: igual a hoy;\n- sin scroll horizontal ni errores de consola.\nGuarda contact sheets y capturas en `work/out/RZ2/`. Da tu opinión de diseño (impacto) aparte del veredicto.', 'E2E-RZ.txt')
RZ3 = rev('RZ3', 're-revisión tras los arreglos', 'cada BLOCKING de RZ1 y RZ2: ¿arreglado de verdad? (mide y graba de nuevo lo visual). Gates y la e2e más reciente (`E2E-RZ2.txt`) en verde.', 'E2E-RZ2.txt', '`work/out/{RZ1,RZ2,RZ3-v1}/report.md` que existan, ')

for k, v in dict(XZ1=XZ1, XZ2=XZ2, XZ3=XZ3, XZ4=XZ4, RZ1=RZ1, RZ2=RZ2, RZ3=RZ3).items():
    (OUT / f'{k}.md').write_text(v)
print('ok')
