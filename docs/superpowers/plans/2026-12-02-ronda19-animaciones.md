# Ronda 19 — Animaciones: portada que se presenta, respuesta a acciones, pasos y transiciones (plan)

> Ejecución: `work/ronda19.sh`. Haiku implementa, opus revisa, ≤ 20 min por fase, agentes en paralelo, worktrees `activa-gye-wt/<id>`. Nunca push, deploy ni nube.

Pedido de la dueña (02/12/2026): que la página deje de ser estática y que la interacción impacte, usando skills de animación web, **sin perder los medios ni la información ya definidos** (videos, fotos, textos, datos).

## Skills que se usan (instaladas en `/home/kerly/Desktop/proyects/activa-gye/.claude/skills/`, fuera del repo)

| Skill | Para qué | Quién la lee |
|---|---|---|
| `gsap-react`, `gsap-core`, `gsap-timeline` | `useGSAP` con `scope`, limpieza, tweens, timeline de la portada | XY1, XY2, XY4 |
| `gsap-plugins` (sección SplitText) | título de la portada por líneas con máscara | XY1 |
| `gsap-scrolltrigger`, `gsap-performance` | línea de los pasos de Nutrición; solo transform/opacity | XY4, RY1 |
| `react-view-transitions` (Vercel) | tarjeta → portada con `<ViewTransition name>` de React 19.3 | XY5 |
| `ui-animation` | duraciones, curvas, recetas (modal, número, éxito, pestañas), formato de revisión | XY2, XY3, RY1 |
| `web-motion` | grabar la página y revisar la animación cuadro por cuadro | RY2 (y cada implementador para verse) |
| `frontend-design` (ya instalada) | un solo momento llamativo por página; nada de «fade-up» en cada sección | todos |

Cada brief da la ruta absoluta del `SKILL.md` y las secciones que debe leer antes de escribir código.

## Reglas para todas las tareas
- **No se toca ningún medio ni texto:**
  - los videos `public/video/*` y las fotos `public/img/*` se quedan como están;
  - los títulos, los textos, los botones y sus destinos se quedan como están;
  - las animaciones solo cambian **cómo** aparecen las cosas, no **qué** aparece.
- **Reducir movimiento:** con `prefers-reduced-motion: reduce`, todo queda en su estado final, sin movimiento. GSAP usa `gsap.matchMedia()`; el CSS usa `@media (prefers-reduced-motion: reduce)`.
- **Qué se anima:** solo `transform` y `opacity` (el color se permite en estados). Nada de `transition: all`. No se animan `width`, `height`, `top` ni `left`.
- **Duraciones:** interfaz 150–300 ms, con la curva de entrada `cubic-bezier(0.22, 1, 0.36, 1)`; portada como máximo 1,2 s en total.
- **Sin JavaScript o antes de animar, el contenido es visible:** nada queda oculto si GSAP no corre.
- **Accesibilidad:** el título partido por SplitText se sigue leyendo entero; `getByRole('heading', { name })` debe seguir funcionando. El foco no espera a ninguna animación.
- **360 px:** sin scroll horizontal (`html { overflow-x: clip }` si hace falta).
- Fase 2/3 apagadas: las animaciones no muestran nada que la fase oculte.

## R0 — base (HECHA en main: 2f0cf04, 5393ccd)
- `npm install gsap @gsap/react`.
- `src/lib/motion.ts`:
  - registra `useGSAP`, `SplitText` y `ScrollTrigger`;
  - exporta `EASE_ENTER = 'cubic-bezier(0.22, 1, 0.36, 1)'`, `EASE_MOVE`, `DUR = { press: 0.12, ui: 0.24, hero: 1.0 }` y `REDUCED = '(prefers-reduced-motion: reduce)'`.
- En `src/index.css`:
  - `--ease-enter` y `--ease-move`;
  - el bloque global `@media (prefers-reduced-motion: reduce)`, que pone las animaciones y transiciones en 0.01 ms;
  - `html { overflow-x: clip }`.
- `src/test/setup.ts`: `window.matchMedia` falso; **por defecto las pruebas corren como «reducir movimiento»**. Una prueba que necesite movimiento sobrescribe `window.matchMedia`.
- Importa SIEMPRE `gsap`, `useGSAP`, `ScrollTrigger` y `SplitText` desde `src/lib/motion.ts`, nunca desde `'gsap'` suelto.

## Fases

| Fase | Agentes (paralelo) | Qué |
|---|---|---|
| R1 | **XY1** ‖ **XY2** ‖ **XY3** (haiku) | XY1 portada · XY2 check, racha, recetas y comprobante · XY3 pestañas, diálogos y botones |
| R2 | **XY4** ‖ **XY5** ‖ **XY6** (haiku) | XY4 pasos de Nutrición · XY5 tarjeta → página · XY6 e2e de movimiento y reducción |
| R3 | — | gates + `db reset`/`test db` + e2e completa sobre main |
| R4 | **RY1** ‖ **RY2** (opus) | RY1 código, rendimiento y accesibilidad · RY2 grabaciones a 360/1280 |
| R5 (si DO NOT SHIP) | **XY7** → e2e → **RY3** | arreglos y re-revisión (hasta 2 vueltas) |

### XY1 — Portada que se presenta
- Nuevo `src/components/layout/Portada.tsx`. Envuelve el contenido de la portada y anima con un `useGSAP` con `scope`. Es un solo timeline, de ≤ 1,2 s:
  1. el video (o la foto) entra de `opacity 0 → 1` y `scale 1.06 → 1`;
  2. el `h1` entra por líneas: SplitText `type: 'lines'`, `mask: 'lines'`, `autoSplit: true`, esperando a `document.fonts.ready`;
  3. la frase entra con fade, y luego los botones suben 12 px y aparecen;
  4. al final aparece una flecha «bajar» con un rebote suave, solo 2 veces, y no en bucle infinito.
- Se usa en **Inicio, Nutrición, Psicología y Deportes**:
  - se conserva `PortadaVideo` con sus mismos videos;
  - Deportes sigue con su foto `/img/hero.jpg`.
- La animación corre una vez por carga de página, no en cada render.
- Vitest:
  - el `h1` conserva su nombre accesible;
  - con `matchMedia(REDUCED)` verdadero no se crea ningún tween (mock de `gsap`).

### XY2 — Check del día, racha y recetas
- `src/components/plan/CheckinCard.tsx` (y la fila de `TrialItemRow` si marca cumplido):
  - al marcar cumplido, el ícono de check se dibuja con un SVG `stroke-dashoffset` de 300 ms;
  - el botón confirma en el lugar: «¡Cumplido!» se queda y luego vuelve (receta *Success* de ui-animation).
- **Racha** (`CalendarioTab.tsx` y donde se muestre el número): cuando el número sube, entra contando desde el valor anterior, en ≤ 600 ms (receta *Number pop-in*/odómetro). El texto final es idéntico al de hoy.
- **Recetas** (`PagosTab.tsx` y `SuscribirmePage.tsx`):
  - debajo de «Te quedan X de Y recetas» va una barra que se llena con `scaleX` desde 0 hasta X/Y en 500 ms;
  - el texto no cambia;
  - con `quota = 0` no hay barra.
- **Comprobante** (`ComprobanteForm.tsx` y el estado en `PagosTab.tsx`, ambos de XY2 para no chocar): el cambio «pendiente → Comprobante enviado / En revisión» hace un crossfade de 250 ms con `blur(2px)`.
- Vitest: los textos y los números finales son los mismos de antes.

### XY3 — Pestañas, diálogos y comprobante
- **Pestañas:** subrayado que se desliza (con `transform`) entre las pestañas activas en:
  - `MiPanelPage.tsx`;
  - `PerfilPage.tsx`;
  - `nutri/PacientePage.tsx`;
  - `admin/AdminPlantillaPage.tsx`.

  Va en un componente común `src/components/ui/TabIndicator.tsx`. Las teclas y los `role="tab"` no cambian.
- **`ConfirmDialog.tsx`:**
  - entra con el fondo en fade y la caja de `scale .96 → 1`, en 200 ms, con `@starting-style`;
  - sale en 150 ms;
  - el foco sigue yendo a «Cancelar» de inmediato.
- **Botones** (`src/components/ui/Button.tsx`):
  - al presionar, `:active` aplica `scale(.97)` a 0 ms y vuelve en 120 ms;
  - se agrega `touch-action: manipulation`.
- Vitest: el foco del diálogo y la navegación por teclado entre pestañas siguen iguales.

### XY4 — Pasos de Nutrición que se dibujan
- `NutricionPage.tsx`: lista de pasos (1 paso con la fase 2 apagada y 3 con la fase 2 encendida).
  - Una línea entre los íconos se dibuja con ScrollTrigger `scrub` y `power2.inOut`, de 25 % a 75 % del bloque.
  - Cada ícono hace un `scale 0.9 → 1` cuando la línea llega.
- Con 1 solo paso no hay línea.
- En móvil la línea es vertical; en md+ es horizontal.
- No se aplica a ninguna otra sección.

### XY5 — Tarjeta → página
- `DeportesPage.tsx` → `/deportes/:id` (`DeportePage.tsx`) y `PlaceCard.tsx` → `/lugares/:id` (`LugarPage.tsx`):
  - la foto de la tarjeta lleva `<ViewTransition name={\`deporte-${id}\`}>` (y `lugar-${id}`);
  - la portada o foto de la página destino lleva el mismo `name`;
  - la navegación ocurre dentro de una Transition; comprobar con React Router 8 cómo se activa y documentarlo en el informe.
- Volver atrás hace el recorrido inverso.
- En navegadores sin soporte, la navegación funciona igual que hoy.
- CSS de `react-view-transitions/references/css-recipes.md`:
  - 300–400 ms;
  - el resto de la página con fade corto.
- Vitest/e2e: los enlaces y las rutas no cambian.

### XY6 — e2e de movimiento
- `e2e/animaciones.spec.ts`:
  - Inicio, Nutrición, Psicología (fase 3) y Deportes cargan, y a los 1,5 s el `h1` y el botón principal se ven (`toBeVisible`, opacidad final 1);
  - con `test.use({ reducedMotion: 'reduce' })`, el `h1` tiene opacidad 1 desde el primer cuadro y no hay transform aplicado;
  - a 360 px no hay scroll horizontal en las 4 portadas, ni en `/mi-panel` con un paciente de prueba;
  - los `src` de los videos son los de hoy (`inicio-portada`, `nutricion-portada`, `psicologia-portada`).
- No toca código de la app.

### RY1 (opus) — código, rendimiento y accesibilidad
Usa el formato de `ui-animation/references/review-format.md` y `gsap-performance`. Revisa:
- la limpieza en `useGSAP`;
- que no queden ScrollTriggers ni SplitText sin revertir;
- solo transform/opacity;
- la reducción de movimiento en todo;
- el foco y el teclado;
- el peso del bundle (informa el antes y el después);
- que ningún medio ni texto cambió: `git diff` sobre `public/` y los textos visibles.

### RY2 (opus) — pantallas en movimiento
Con `web-motion`:
- graba la portada de las 4 páginas, el check, la racha, las pestañas, el diálogo y la tarjeta → página, a 360 y 1280;
- arma contact sheets y juzga el timing y las curvas según los 12 principios;
- confirma que con reducción de movimiento todo queda quieto;
- guarda los cuadros en `work/out/RY2/`.

## Lo que no debe pasar
- Un video, una foto o un texto distinto del de hoy.
- Contenido invisible si la animación no corre, o con la reducción de movimiento activa.
- Animaciones en bucle, salvo los videos de fondo que ya existen.
- Scroll horizontal a 360 px.
- El foco o un clic que esperan a una animación.
- E2E existentes que se rompen.
- «Fade-up» en todas las secciones.

## Después de la cadena (solo con «despliega» de la dueña)
Build con `.env.nube`, `wrangler deploy`, `git push`. No hay migraciones.
