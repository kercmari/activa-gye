import { useRef, type ReactNode } from 'react';
import { ArrowDown } from 'lucide-react';
import { GSAP_EASE_ENTER, MOTION_OK, SplitText, gsap, prefiereMenosMovimiento, useGSAP } from '../../lib/motion';

interface PortadaProps {
  /** Medio de fondo (video o foto). Va dentro de `data-portada="medio"`. */
  medio: ReactNode;
  /** Velo o degradado encima del medio (estático). */
  velo?: ReactNode;
  /** Contenido: el eyebrow, y los elementos con `data-portada="titulo"`, `"texto"` y `"acciones"`. */
  children: ReactNode;
  /** Clases de la sección. */
  className?: string;
  /** Clases del contenedor del texto (alineación, padding). */
  contenidoClassName?: string;
  /** Qué hace la flecha «bajar». Si no se pasa, baja a la sección siguiente. */
  onBajar?: () => void;
  /** false: sin flecha «Bajar» (p. ej. si el contenido llega al borde inferior, como el buscador de Deportes). */
  flecha?: boolean;
}

/**
 * Portada que se presenta (ronda 19). Un solo `useGSAP` con `scope`, creado solo con movimiento permitido:
 * medio (fade + scale 1.06→1), título por líneas (SplitText con máscara), frase (fade), botones (y 12→0) y
 * flecha «bajar» (dos rebotes al final). Total ≤ 1,2 s. Con «reducir movimiento» no se crea nada: todo queda visible.
 */
export default function Portada({ medio, velo, children, className = '', contenidoClassName = '', onBajar, flecha = true }: PortadaProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        const q = (nombre: string) => root.querySelector<HTMLElement>(`[data-portada="${nombre}"]`);
        const medioEl = q('medio');
        const texto = q('texto');
        const acciones = q('acciones');
        const flecha = q('bajar');
        const titulo = q('titulo');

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
    },
    { scope: ref },
  );

  function bajar() {
    if (onBajar) return onBajar();
    const siguiente = ref.current?.nextElementSibling;
    siguiente?.scrollIntoView({ behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth', block: 'start' });
  }

  return (
    <section ref={ref} className={`relative overflow-hidden ${className}`}>
      <div data-portada="medio" className="pointer-events-none absolute inset-0">
        {medio}
      </div>
      {velo}
      <div className={`relative ${contenidoClassName}`}>{children}</div>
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
