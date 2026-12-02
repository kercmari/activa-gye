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




EXTRA = '## Qué construir (la dueña quiere IMPACTO en Inicio) — los non-blocking de diseño de `work/out/RZ2/report.md`\n1. **Servicios que se montan sobre el video (md+ y móvil):** `#servicios` con fondo (el del body, `bg-surface`) y `relative z-10`; su estado final se solapa con el borde inferior del marco (≈ 12vh en md+, ≈ 8vh en móvil) usando `y` en GSAP (estado final dentro de la escena), NO `margin-top` en el layout base: sin escena (reducir movimiento / sin JS) Inicio queda EXACTAMENTE como hoy. Las tarjetas suben desde detrás del borde del video. Sin franja vacía entre video y «Elige tu servicio» en ningún punto del scroll (mídelo con capturas a 1280 y 360).\n2. **El marco se lee en los cuatro lados (md+):** filo sutil estático en el marco (`ring-1 ring-white/10` o `box-shadow` suave, sin animar) e inset superior 11 % para que no quede bajo el header fijo.\n3. **Móvil con más presencia:** marco a `inset(6% 5% 6% 5% round 24px)` y el texto sube un poco más; sigue sin pin, sin scroll horizontal y sin cambiar el alto de la página.\n4. **Código:** un solo `gsap.matchMedia()` con dos `.add` en `EscenaInicio`; en `HomePage.tsx` quita el andamio `APERTURA` y pasa `apertura` directo.\nMide antes y después con `web-motion` (contact sheets en `work/out/XZ5/`). Las pruebas e2e de `inicio-escena.spec.ts` y `animaciones.spec.ts` deben pasar SIN debilitarlas (si un selector o valor cambia por diseño, ajústalo con el valor nuevo exacto y explícalo).\n'
XZ5 = impl('XZ5', 'remate de la escena: servicios sobre el video y móvil', f"""**Archivos que son tuyos (solo estos):** `src/components/home/EscenaInicio.tsx` y `src/components/home/EscenaInicio.test.tsx`. NADA de `Portada.tsx`, `HomePage.tsx` ni `e2e/**` (XZ6 trabaja a la vez).
**Lee:** `work/out/RZ1/report.md`, `work/out/RZ2/report.md`, `work/out/RZ3/report.md` (y `-v1` si existen), `work/out/XZ4/report.md`; skills `{SK}/gsap-scrolltrigger/SKILL.md`, `{SK}/web-motion/SKILL.md`, `{SK}/ui-animation/references/clip-path-techniques.md`.
""" + EXTRA + f"""
**Tu parte:** los puntos 1 (servicios sobre el video), 3 (móvil) y la mitad de 4 (un solo `gsap.matchMedia()`). El punto 2 (filo del marco, inset superior 11 %) y el andamio `APERTURA` son de XZ6; el inset superior 11 % sí va en TU timeline (`inset(11% 5% 9% 5% round 28px)`).
{E2E} Corre `npx playwright test e2e/inicio-escena.spec.ts e2e/animaciones.spec.ts` con tu preview y anota el resultado (si falla un valor que XZ6 ajusta, dilo en «Pedidos al orquestador»).""", 'la cadena une, corre la e2e completa y las revisiones RZ4 ‖ RZ5.')

XZ6 = impl('XZ6', 'remate: filo del marco, limpieza de HomePage y e2e', f"""**Archivos que son tuyos (solo estos):** `src/components/layout/Portada.tsx` (+ test) SOLO para el filo del marco, `src/pages/HomePage.tsx` (+ test) y `e2e/inicio-escena.spec.ts`. NADA de `EscenaInicio.tsx` (XZ5 trabaja a la vez).
**Lee:** `work/out/RZ1/report.md`, `work/out/RZ2/report.md`, `work/out/RZ3/report.md`, `work/out/XZ4/report.md`; skill `{SK}/ui-animation/SKILL.md`.
""" + EXTRA + f"""
**Tu parte:**
- punto 2: filo sutil ESTÁTICO en `data-escena="marco"` que solo se nota cuando el marco está recortado (p. ej. `ring-1 ring-white/10` + `rounded-[28px]` no sirve porque el recorte es clip-path: usa un elemento hermano decorativo o `outline` que la escena no tape; elige y explícalo) y que con reducir movimiento NO cambie el aspecto de las portadas;
- mitad de 4: quita el andamio `APERTURA` de `HomePage.tsx` y pasa `apertura` directo;
- e2e: XZ5 cambia el marco a `inset(11% 5% 9% 5% round 28px)` en md+ y `inset(6% 5% 6% 5% round 24px)` en móvil y monta `#servicios` sobre el borde del video; ajusta `e2e/inicio-escena.spec.ts` a esos valores EXACTOS (sin debilitar) y agrega: «sin franja vacía: al soltar el pin a 1280, el borde superior de `#servicios` queda por encima del borde inferior del marco».
{E2E}""", 'la cadena une, corre la e2e completa y las revisiones RZ4 ‖ RZ5.')

RZ4 = rev('RZ4', 'remate: código, limpieza y reducir movimiento', 'el diff de XZ5 y XZ6 (`git log -p 4d6efa8..HEAD`):\n- un solo `gsap.matchMedia()`; limpieza al volver a Inicio ×3 (`scrollHeight` estable, sin pin-spacer huérfano, `ScrollTrigger.getAll().length` estable);\n- reducir movimiento: Inicio y las otras 3 portadas idénticos a antes (capturas contra `b151bec` en un worktree en /tmp que borras al final);\n- el filo no cambia nada sin escena;\n- e2e: ningún valor debilitado;\n- e2e completa ya medida.', 'E2E-RZb.txt', '`work/out/{RZ1,RZ2,RZ3}/report.md`, `work/out/{XZ4,XZ5,XZ6}/report.md`, ')
RZ5 = rev('RZ5', 'remate: la escena en movimiento', 'con `web-motion` (`analyze.sh` a 1280 con pin y a 360 sin pin; `record-autoplay.mjs` para la apertura):\n- servicios montados sobre el borde del video, sin franja vacía en ningún punto;\n- marco legible en los cuatro lados y no bajo el header;\n- móvil con más presencia, sin scroll horizontal;\n- apertura: «Comenzar» visible antes de 1,5 s.\nContact sheets en `work/out/RZ5/`. Da tu opinión de impacto aparte del veredicto.', 'E2E-RZb.txt', '`work/out/{RZ1,RZ2,RZ3}/report.md`, `work/out/{XZ4,XZ5,XZ6}/report.md`, ')
XZ7 = impl('XZ7', 'arreglos de la revisión del remate', f"""**Archivos que son tuyos:** los que nombren los BLOCKING de `work/out/RZ4/report.md` y `work/out/RZ5/report.md`.
**Lee además:** `work/out/E2E-RZb.txt` y las skills que cite cada hallazgo.
Arregla CADA BLOCKING con el cambio mínimo y su prueba, sin cambiar medios ni textos. {E2E}
En el reporte, tabla hallazgo → arreglado (archivo:línea) / no reproducido (evidencia).""", 'la cadena corre la e2e completa y la re-revisión RZ6.')
RZ6 = rev('RZ6', 're-revisión del remate', 'cada BLOCKING de RZ4 y RZ5: ¿arreglado de verdad? (mide y graba de nuevo lo visual). Gates y `E2E-RZc.txt` en verde.', 'E2E-RZc.txt', '`work/out/{RZ4,RZ5,XZ7}/report.md`, ')
for k, v in dict(XZ5=XZ5, XZ6=XZ6, RZ4=RZ4, RZ5=RZ5, XZ7=XZ7, RZ6=RZ6).items():
    (OUT / f'{k}.md').write_text(v)
print('ok')
