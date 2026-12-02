import { useRef, type ReactNode } from 'react';
import { gsap, useGSAP } from '../../lib/motion';

/** md+ con movimiento permitido: la portada se fija y el marco del video se encoge. */
const ESCENA_MD = '(min-width: 768px) and (prefers-reduced-motion: no-preference)';
/** Móvil con movimiento permitido: sin pin (la barra del navegador mueve el viewport). */
const ESCENA_MOVIL = '(max-width: 767px) and (prefers-reduced-motion: no-preference)';

const RECORTE_INICIAL = 'inset(0% 0% 0% 0% round 0px)';
const RECORTE_MD = 'inset(9% 5% 9% 5% round 28px)';
const RECORTE_MOVIL = 'inset(4% 4% 4% 4% round 22px)';

interface EscenaInicioProps {
  /** La portada y la sección de servicios, en ese orden. */
  children: ReactNode;
}

/**
 * Escena de Inicio (ronda 20, B: «el video se convierte en la página»). Envuelve la portada y los servicios.
 * - md+: la portada se fija (pin) mientras el marco `data-escena="marco"` se encoge, el texto `data-escena="texto"`
 *   se hace más chico y sube, y la flecha se desvanece. Después de soltar el pin, `#servicios` sube sobre el video
 *   y sus tarjetas (`data-escena="tarjeta"`) entran con stagger.
 * - móvil: sin pin; el marco se encoge y el texto sube mientras la portada sale de la pantalla.
 * - con «reducir movimiento» no se crea nada: Inicio queda como antes.
 * Los wrappers se buscan dentro del `scope` y, si no existen, la escena sale sin animar (no falla).
 */
export default function EscenaInicio({ children }: EscenaInicioProps) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const portada = root.firstElementChild as HTMLElement | null;
      if (!portada) return;
      const marco = root.querySelector<HTMLElement>('[data-escena="marco"]');
      const medio = root.querySelector<HTMLElement>('[data-portada="medio"]');
      const texto = root.querySelector<HTMLElement>('[data-escena="texto"]');
      const flecha = root.querySelector<HTMLElement>('[data-portada="bajar"]');
      const servicios = root.querySelector<HTMLElement>('[data-escena="servicios"]');
      const h2 = servicios?.querySelector<HTMLElement>('h2') ?? null;
      const tarjetas = Array.from(root.querySelectorAll<HTMLElement>('[data-escena="tarjeta"]'));

      gsap.matchMedia().add(ESCENA_MD, () => {
        // Portada fija: 0→60 % marco, 0→50 % texto, 0→25 % flecha; 60→100 % sin cambios (el fondo se ve alrededor).
        const tl = gsap.timeline({
          defaults: { ease: 'power2.inOut' },
          scrollTrigger: { trigger: portada, start: 'top top', end: '+=110%', pin: true, scrub: 0.6, anticipatePin: 1 },
        });
        if (marco) tl.fromTo(marco, { clipPath: RECORTE_INICIAL }, { clipPath: RECORTE_MD, duration: 0.6 }, 0);
        if (medio) tl.fromTo(medio, { scale: 1 }, { scale: 1.08, duration: 0.6 }, 0);
        if (texto) {
          gsap.set(texto, { transformOrigin: '0% 0%' });
          tl.fromTo(texto, { y: 0, scale: 1 }, { y: '-6vh', scale: 0.86, duration: 0.5 }, 0);
        }
        if (flecha) tl.to(flecha, { opacity: 0, duration: 0.25 }, 0);
        tl.to({}, { duration: 0.4 }, 0.6);

        // Servicios al soltar el pin: suben sobre el borde del video; el h2 entra antes que las tarjetas.
        if (servicios) {
          gsap.set(servicios, { position: 'relative', zIndex: 2 });
          const entrada = gsap.timeline({
            defaults: { ease: 'power2.out' },
            scrollTrigger: { trigger: servicios, start: 'top bottom', end: 'top 55%', scrub: true },
          });
          entrada.fromTo(servicios, { y: '25vh' }, { y: 0, duration: 1, immediateRender: false }, 0);
          if (h2) entrada.fromTo(h2, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.4 }, 0);
          if (tarjetas.length) {
            entrada.fromTo(tarjetas, { y: 60, opacity: 0.001 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.12 }, 0.3);
          }
        }
      });

      gsap.matchMedia().add(ESCENA_MOVIL, () => {
        // Sin pin: el marco se encoge y el texto sube mientras la portada sale de la pantalla.
        const salida = gsap.timeline({
          defaults: { ease: 'power2.inOut' },
          scrollTrigger: { trigger: portada, start: 'top top', end: 'bottom top', scrub: true },
        });
        if (marco) salida.fromTo(marco, { clipPath: RECORTE_INICIAL }, { clipPath: RECORTE_MOVIL }, 0);
        if (texto) salida.fromTo(texto, { y: 0 }, { y: '-4vh' }, 0);

        if (servicios && tarjetas.length) {
          const entrada = gsap.timeline({
            defaults: { ease: 'power2.out' },
            scrollTrigger: { trigger: servicios, start: 'top bottom', end: 'top 70%', scrub: true },
          });
          entrada.fromTo(tarjetas, { y: 60, opacity: 0.001 }, { y: 0, opacity: 1, stagger: 0.12 }, 0);
        }
      });
    },
    { scope: ref },
  );

  return (
    <div ref={ref} data-escena="escena">
      {children}
    </div>
  );
}
