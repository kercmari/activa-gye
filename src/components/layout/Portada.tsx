import { useRef, type ReactNode } from 'react';
import { ArrowDown } from 'lucide-react';
import { GSAP_EASE_ENTER, MOTION_OK, SplitText, gsap, prefiereMenosMovimiento, useGSAP } from '../../lib/motion';

interface PortadaProps {
  /** Medio de fondo (video o foto). Va dentro de `data-portada="medio"`. */
  medio: ReactNode;
  /** Velo o degradado encima del medio (estático). Va dentro de `data-escena="marco"`. */
  velo?: ReactNode;
  /** Contenido: el eyebrow, y los elementos con `data-portada="titulo"`, `"texto"` y `"acciones"`. Va dentro de `data-escena="texto"`. */
  children: ReactNode;
  /** Clases de la sección. */
  className?: string;
  /** Clases del contenedor del texto (alineación, padding). */
  contenidoClassName?: string;
  /** Qué hace la flecha «bajar». Si no se pasa, baja a la sección siguiente. */
  onBajar?: () => void;
  /** false: sin flecha «Bajar» (p. ej. si el contenido llega al borde inferior, como el buscador de Deportes). */
  flecha?: boolean;
  /** true: apertura de cine al cargar (franja que se abre, título, frase, botones y flecha; ≤ 1,8 s). Solo Inicio. */
  apertura?: boolean;
}

/** Apertura: el título empieza cuando la franja va por la mitad (1,1 s × 0,5). */
const APERTURA_TITULO_EN = 0.55;

/**
 * Portada que se presenta (ronda 19). Un solo `useGSAP` con `scope`, creado solo con movimiento permitido:
 * medio (fade + scale 1.06→1), título por líneas (SplitText con máscara), frase (fade), botones (y 12→0) y
 * flecha «bajar» (dos rebotes al final). Total ≤ 1,2 s. Con «reducir movimiento» no se crea nada: todo queda visible.
 *
 * Con `apertura` (ronda 20, A): la franja del medio se abre y el contenido entra después; una tecla, un clic o
 * el scroll llevan la apertura a su final. Al terminar se quita el `clip-path` del medio para que el marco
 * (`data-escena="marco"`) lo pueda animar después.
 */
export default function Portada({
  medio,
  velo,
  children,
  className = '',
  contenidoClassName = '',
  onBajar,
  flecha = true,
  apertura = false,
}: PortadaProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    (_context, contextSafe) => {
      const root = ref.current;
      if (!root) return;
      const seguro = contextSafe ?? ((fn: () => void) => fn);
      gsap.matchMedia().add(MOTION_OK, () => {
        const q = (nombre: string) => root.querySelector<HTMLElement>(`[data-portada="${nombre}"]`);
        const medioEl = q('medio');
        const texto = q('texto');
        const acciones = q('acciones');
        const flecha = q('bajar');
        const titulo = q('titulo');

        if (apertura) return iniciarApertura({ medioEl, texto, acciones, flecha, titulo });

        if (medioEl) gsap.from(medioEl, { opacity: 0, scale: 1.06, duration: 0.9, ease: GSAP_EASE_ENTER });

        // SplitText con autoSplit re-divide al cargar las fuentes; la animación se crea dentro de onSplit.
        if (titulo) {
          SplitText.create(titulo, {
            type: 'lines',
            mask: 'lines',
            autoSplit: true,
            aria: 'auto',
            onSplit(self) {
              return gsap.from(self.lines, { yPercent: 100, duration: 0.8, delay: 0.12, stagger: 0.08, ease: GSAP_EASE_ENTER });
            },
          });
        }

        if (texto) gsap.from(texto, { opacity: 0, duration: 0.4, delay: 0.4, ease: GSAP_EASE_ENTER });
        if (acciones) gsap.from(acciones, { opacity: 0, y: 12, duration: 0.45, delay: 0.55, ease: GSAP_EASE_ENTER });

        if (flecha) {
          gsap.from(flecha, { opacity: 0, duration: 0.2, delay: 0.6 });
          // Dos rebotes (4 medios saltos) que terminan a 1,2 s; después se queda quieta.
          gsap.to(flecha, {
            keyframes: [{ y: -8, duration: 0.125 }, { y: 0, duration: 0.125 }, { y: -8, duration: 0.125 }, { y: 0, duration: 0.125 }],
            delay: 0.7,
            ease: 'sine.inOut',
          });
        }
      });

      /** Apertura de cine: un solo timeline (≤ 1,8 s) que se puede saltar a su final. */
      function iniciarApertura(els: {
        medioEl: HTMLElement | null;
        texto: HTMLElement | null;
        acciones: HTMLElement | null;
        flecha: HTMLElement | null;
        titulo: HTMLElement | null;
      }) {
        const { medioEl, texto, acciones, flecha: flechaEl, titulo } = els;
        const tl = gsap.timeline({ defaults: { ease: GSAP_EASE_ENTER } });
        let quitados = false;

        // Franja horizontal (47 % arriba y abajo) que se abre, con el medio pasando de 1,15 a 1.
        if (medioEl) {
          tl.fromTo(
            medioEl,
            { clipPath: 'inset(47% 0% 47% 0%)', scale: 1.15 },
            { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.1, ease: 'power4.inOut' },
            0,
          );
        }

        // Título por líneas desde la mitad de la franja. Si las fuentes cambian, SplitText re-divide y
        // revierte la animación anterior (que sale del timeline), y onSplit la vuelve a añadir.
        if (titulo) {
          SplitText.create(titulo, {
            type: 'lines',
            mask: 'lines',
            autoSplit: true,
            aria: 'auto',
            onSplit(self) {
              const lineas = gsap.from(self.lines, { yPercent: 100, duration: 0.7, stagger: 0.06, ease: GSAP_EASE_ENTER });
              tl.add(lineas, APERTURA_TITULO_EN);
              return lineas;
            },
          });
        }

        // La cola termina en 1,35 s (antes de 1,5 s, cuando el botón principal ya debe verse).
        if (texto) tl.from(texto, { opacity: 0, duration: 0.4 }, 0.8);
        if (acciones) tl.from(acciones, { opacity: 0, y: 12, duration: 0.4 }, 0.9);
        if (flechaEl) tl.from(flechaEl, { opacity: 0, duration: 0.3 }, 1.05);

        // Al terminar (o al saltar) se quita el clip-path inline del medio para que el marco lo use.
        const quitarListeners = () => {
          if (quitados) return;
          quitados = true;
          window.removeEventListener('wheel', saltar);
          window.removeEventListener('touchmove', saltar);
          window.removeEventListener('keydown', saltar);
          window.removeEventListener('click', saltar);
        };
        const terminar = () => {
          quitarListeners();
          if (medioEl) gsap.set(medioEl, { clearProps: 'clipPath' });
        };
        tl.eventCallback('onComplete', terminar);

        const saltar = seguro(() => {
          if (tl.progress() >= 1) return quitarListeners();
          tl.progress(1);
          terminar();
        });

        window.addEventListener('wheel', saltar, { passive: true });
        window.addEventListener('touchmove', saltar, { passive: true });
        window.addEventListener('keydown', saltar);
        window.addEventListener('click', saltar);

        return () => {
          quitarListeners();
          tl.kill();
        };
      }
    },
    { scope: ref, dependencies: [apertura] },
  );

  function bajar() {
    if (onBajar) return onBajar();
    const siguiente = ref.current?.nextElementSibling;
    siguiente?.scrollIntoView({ behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth', block: 'start' });
  }

  return (
    <section ref={ref} className={`relative overflow-hidden ${className}`}>
      {/* Filo estático: el drop-shadow va en el wrapper (no en el marco, que el clip-path de la escena recorta y
          se llevaría su propio filo). Solo se ve cuando el marco está recortado: fuera de la sección el halo queda oculto
          por overflow-hidden, así que sin escena no cambia nada. */}
      <div data-escena="filo" className="absolute inset-0 [filter:drop-shadow(0_0_1px_rgba(255,255,255,0.35))]">
        <div data-escena="marco" className="absolute inset-0">
          <div data-portada="medio" className="pointer-events-none absolute inset-0">
            {medio}
          </div>
          {velo}
        </div>
      </div>
      <div data-escena="texto" className={`relative ${contenidoClassName}`}>
        {children}
      </div>
      {flecha && (
        <button
          type="button"
          data-portada="bajar"
          aria-label="Bajar"
          onClick={bajar}
          className="absolute bottom-3 left-0 right-0 mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/40 text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-blue"
        >
          <ArrowDown className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
