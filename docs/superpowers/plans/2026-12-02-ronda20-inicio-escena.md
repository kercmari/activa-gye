# Ronda 20 — Inicio con impacto: apertura de cine (A) y el video se convierte en la página (B) (plan)

> Ejecución: `work/ronda20.sh`. Haiku implementa, opus revisa, ≤ 20 min por fase, agentes en paralelo, worktrees `activa-gye-wt/<id>`. Nunca push, deploy ni nube.

Pedido de la dueña (02/12/2026): las animaciones de la ronda 19 se sienten simples. Quiere algo que impacte **en Inicio**, con el formato que ya existe. Eligió **A + B**.

## Qué no cambia (regla dura)
- El video `inicio-portada`, el título, la frase, «Comenzar», «Elige tu servicio», las tarjetas, sus textos, destinos y `aria-label`, la nota final y el orden del DOM.
- **Sin JavaScript, con «reducir movimiento» o si GSAP falla, Inicio se ve exactamente como hoy:** portada y debajo los servicios.
- Todo lo de la ronda 19 (las otras portadas, las pestañas, etc.) sigue igual.

## A — Apertura de cine (al cargar, una sola vez)
Va en `Portada` como prop nueva `apertura?: boolean` (por defecto `false`; solo Inicio la pasa en `true`):
1. Pantalla con fondo `navy-900`. El medio (`data-portada="medio"`) aparece como una **franja horizontal delgada** en el centro, con `clip-path: inset(47% 0 47% 0)`.
2. La franja **se abre** hasta `inset(0% 0 0% 0)` en ≈ 1,1 s con `power4.inOut`, y al mismo tiempo pasa de `scale 1.15` a `scale 1`.
3. Cuando la franja va por la mitad, el título entra por líneas (SplitText, como hoy) y después la frase, los botones y la flecha, en el orden actual.
4. Total ≤ 1,8 s. Los botones se pueden usar desde el inicio.
5. Si la persona hace scroll, pulsa una tecla o hace clic durante la apertura, la apertura salta a su final (`progress(1)`).
- Con `apertura` en `false` (las otras portadas) se mantiene la entrada de la ronda 19 sin cambios.

## B — El video se convierte en la página (al bajar, ligado al scroll)
En `HomePage`, con un componente nuevo `src/components/home/EscenaInicio.tsx` que envuelve la portada y la sección de servicios.

### md+ (≥ 768 px)
- **Pin:** la portada se fija con ScrollTrigger (`pin: true`, `scrub: 0.6`, `end: '+=110%'`, `anticipatePin: 1`) mientras corre un timeline:
  - **0 → 60 %:** un marco nuevo `data-escena="marco"`, que envuelve el medio y el velo, se encoge con `clip-path: inset(0% 0% 0% 0% round 0px)` → `inset(9% 5% 9% 5% round 28px)`. Dentro, el medio hace `scale 1 → 1.08`, para que se sienta profundidad.
  - **0 → 50 %:** el texto de la portada (`data-escena="texto"`, que agrupa el eyebrow, el `h1`, la frase y los botones) hace `y 0 → -6vh` y `scale 1 → 0.86`, con `transform-origin` arriba a la izquierda, y se queda visible.
  - **0 → 25 %:** la flecha «bajar» se desvanece.
  - **40 → 100 %:** el fondo de la sección (`navy-900`) se ve alrededor del marco. No cambia de color.
  - Con `power2.inOut` en todo, según la skill web-motion.
- **Servicios (al soltar el pin):** la sección `#servicios` sube **montándose sobre el borde inferior del video**:
  - `y 25vh → 0` con `z-index` encima del marco;
  - las tarjetas con `stagger 0.12` (`y 60 → 0`, `opacity 0.001 → 1`), `scrub` entre `top bottom` y `top 55%`;
  - el `h2` «Elige tu servicio» entra antes que las tarjetas.
- La flecha y «Comenzar» siguen llevando a `#servicios`, al final de la escena.

### Móvil (< 768 px)
- **Sin pin**, porque la barra del navegador mueve el viewport.
- Mientras la portada sale de la pantalla (`scrub`, `start: 'top top'`, `end: 'bottom top'`):
  - el marco se encoge a `inset(4% 4% 4% 4% round 22px)`;
  - el texto sube un poco.
- Las tarjetas de servicio suben con el mismo `scrub` corto.

### Reglas de la escena
- Un solo `useGSAP` con `scope` y `gsap.matchMedia()`:
  - `'(min-width: 768px) and (prefers-reduced-motion: no-preference)'` → la escena md+;
  - `'(max-width: 767px) and (prefers-reduced-motion: no-preference)'` → la escena móvil;
  - con reducir movimiento → nada.
- Se limpia al salir de la página: `ScrollTrigger.getAll().length` vuelve al valor previo, sin pines huérfanos y sin espacio en blanco extra al volver a Inicio.
- `clip-path` es la única propiedad que no es transform/opacity. Se permite **solo** en el marco y en la franja de A, que son momentos únicos y de un solo elemento, con la receta de `ui-animation/references/clip-path-techniques.md`.
- Al redimensionar o girar el teléfono, `ScrollTrigger.refresh()` lo maneja `matchMedia`; no hay saltos.
- Teclado: Tab llega a «Comenzar» y a las tarjetas, en el mismo orden de hoy. Un clic en una tarjeta funciona en cualquier punto del scroll.
- No hay scroll horizontal a 360 px. El alto total de la página en móvil no cambia más allá del pin.

## Interfaces (todos las usan tal cual)
- `Portada`: prop nueva `apertura?: boolean`. **XZ1.**
- `data-escena="escena"`: la raíz del componente `EscenaInicio`. **XZ2.**
- `data-escena="marco"`: el wrapper nuevo dentro de `Portada`, alrededor de `data-portada="medio"` y del velo. Siempre existe, y sin escena no tiene efecto. **XZ1 lo crea**; XZ2 lo anima.
- `data-escena="texto"`: el wrapper del contenido de la portada (`children`). **XZ1 lo agrega** en `Portada`.
- `data-escena="servicios"`: en `<section id="servicios">`. **XZ2.**
- `data-escena="tarjeta"`: en cada `Link` de servicio. **XZ2.**
- `HomePage` pasa `apertura` a `Portada` y envuelve la portada y los servicios en `<EscenaInicio>`. **XZ2.**

## Fases
| Fase | Agentes (paralelo) | Qué |
|---|---|---|
| R1 | **XZ1** ‖ **XZ2** ‖ **XZ3** (haiku) | XZ1 apertura A + marco y texto en `Portada` · XZ2 escena B en `EscenaInicio` + `HomePage` · XZ3 e2e `e2e/inicio-escena.spec.ts` |
| R2 | — | unión + gates + e2e completa sobre main |
| R3 | **RZ1** ‖ **RZ2** (opus) | RZ1 código, limpieza, rendimiento y accesibilidad · RZ2 grabaciones del scroll a 360/1280 (web-motion `analyze.sh`) y de la apertura |
| R4 (si DO NOT SHIP) | **XZ4** → e2e → **RZ3** | arreglos y re-revisión (hasta 2 vueltas) |

XZ2 depende de los wrappers de XZ1 (`marco` y `texto`), y los dos trabajan a la vez. Por eso XZ2 los busca con `querySelector` dentro de su `scope` y no falla si aún no existen: sus pruebas los simulan. La unión los junta.

## e2e (XZ3)
- **Apertura:** a los 2 s, el `h1` «Vitalidad para tu cuerpo y tu mente» tiene opacidad 1 y el marco no tiene recorte, es decir, `clip-path` es `none` o `inset(0…)`.
- **1280 px:**
  - después de 0,5 pantallas de scroll, el marco tiene recorte redondeado;
  - al final, `#servicios` está visible y la primera tarjeta lleva a `/nutricion`;
  - volver a Inicio no deja espacio extra (`scrollHeight` igual que en la primera visita, ± 2 px).
- **360 px:** sin scroll horizontal; las tarjetas son visibles y clicables.
- **Reducir movimiento:**
  - el marco sin recorte;
  - sin pin (el alto de la página es igual al de hoy, medido sin la escena);
  - todo visible.
- **Teclado:** Tab desde el inicio llega a «Comenzar» antes que a la primera tarjeta.

## Después de la cadena (solo con «despliega» de la dueña)
Build con `.env.nube`, `wrangler deploy`, `git push`. No hay migraciones.
