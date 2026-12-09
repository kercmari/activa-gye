import { useRef, type ReactNode } from 'react';
import { gsap, useGSAP } from '../../lib/motion';

/** md+ con movimiento permitido: la portada se fija y el marco del video se encoge. */
const ESCENA_MD = '(min-width: 768px) and (prefers-reduced-motion: no-preference)';
/** Móvil con movimiento permitido: sin pin (la barra del navegador mueve el viewport). */
const ESCENA_MOVIL = '(max-width: 767px) and (prefers-reduced-motion: no-preference)';

const RECORTE_INICIAL = 'inset(0% 0% 0% 0% round 0px)';
const RECORTE_MD = 'inset(11% 5% 9% 5% round 28px)';
const RECORTE_MOVIL = 'inset(6% 5% 6% 5% round 24px)';
/**
 * Cuánto se monta `#servicios` sobre el borde inferior del video. Es estático (margen negativo dentro de la escena):
 * así, al soltar el pin, `#servicios` ya tapa el video y no queda una franja navy vacía (18 vh ≥ la franja de 134 px).
 */
const MONTAJE_MD = '-18vh';
const MONTAJE_MOVIL = '-8vh';
/** Halo fino del marco: solo en md+ con movimiento (su drop-shadow queda bajo el video opaco, no lo aclara). */
const FILO = 'drop-shadow(0 0 1px rgba(255,255,255,0.35))';
/** Fondo de la página: `#servicios` lo toma para tapar el video al montarse. */
const FONDO = 'var(--color-surface)';
/** Fondo de la escena: el mismo azul de la portada, para que no quede una franja clara entre el video y los servicios. */
const FONDO_ESCENA = 'var(--color-navy-900)';

interface EscenaInicioProps {
  /** La portada y la sección de servicios, en ese orden. */
  children: ReactNode;
}

/**
 * Escena de Inicio (ronda 20, B: «el video se convierte en la página»). Envuelve la portada y los servicios.
 * - md+: la portada se fija (pin) mientras el marco `data-escena="marco"` se encoge, el texto `data-escena="texto"`
 *   se hace más chico y sube, y la flecha se desvanece. Después de soltar el pin, `#servicios` (con fondo y encima
 *   del video) se monta sobre su borde inferior y sus tarjetas (`data-escena="tarjeta"`) entran con stagger.
 * - móvil: sin pin; el marco se encoge, el texto sube y `#servicios` se monta sobre el video mientras la portada sale.
 * - con «reducir movimiento» no se crea nada: Inicio queda como antes (sin fondo ni desplazamiento extra).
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
      const filo = root.querySelector<HTMLElement>('[data-escena="filo"]');
      const servicios = root.querySelector<HTMLElement>('[data-escena="servicios"]');
      const h2 = servicios?.querySelector<HTMLElement>('h2') ?? null;
      const tarjetas = Array.from(root.querySelectorAll<HTMLElement>('[data-escena="tarjeta"]'));
      // Sin servicios (profesionales): sin escena de desplazamiento; si no, el pin deja una pantalla vacía debajo.
      if (!servicios) return;

      const mm = gsap.matchMedia();

      mm.add(ESCENA_MD, () => {
        gsap.set(root, { backgroundColor: FONDO_ESCENA });
        if (filo) gsap.set(filo, { filter: FILO });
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

        // Servicios al soltar el pin: encima del video, con fondo, y se montan sobre su borde inferior.
        if (servicios) {
          gsap.set(servicios, { position: 'relative', zIndex: 10, backgroundColor: FONDO, marginTop: MONTAJE_MD });
          const entrada = gsap.timeline({
            defaults: { ease: 'power2.out' },
            scrollTrigger: { trigger: servicios, start: 'top bottom', end: 'top 55%', scrub: true },
          });
          if (h2) entrada.fromTo(h2, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.4 }, 0);
          if (tarjetas.length) {
            entrada.fromTo(tarjetas, { y: 60, opacity: 0.001 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.12 }, 0.3);
          }
        }
      });

      mm.add(ESCENA_MOVIL, () => {
        gsap.set(root, { backgroundColor: FONDO_ESCENA });
        // Sin pin: el marco se encoge y el texto sube mientras la portada sale de la pantalla.
        const salida = gsap.timeline({
          defaults: { ease: 'power2.inOut' },
          scrollTrigger: { trigger: portada, start: 'top top', end: 'bottom top', scrub: true },
        });
        if (marco) salida.fromTo(marco, { clipPath: RECORTE_INICIAL }, { clipPath: RECORTE_MOVIL }, 0);
        if (texto) salida.fromTo(texto, { y: 0 }, { y: '-7vh' }, 0);

        // Servicios: encima del video y montados sobre su borde inferior con el mismo scrub corto.
        if (servicios) {
          // marginBottom = el mismo montaje: al subir 8 vh no deja una franja azul entre los servicios y el pie de página.
          gsap.set(servicios, { position: 'relative', zIndex: 10, backgroundColor: FONDO, marginBottom: MONTAJE_MOVIL });
          const entrada = gsap.timeline({
            defaults: { ease: 'power2.out' },
            scrollTrigger: { trigger: servicios, start: 'top bottom', end: 'top 70%', scrub: true },
          });
          entrada.fromTo(servicios, { y: 0 }, { y: MONTAJE_MOVIL, immediateRender: false }, 0);
          // Móvil: las tarjetas solo suben un poco, sin desvanecerse. Antes entraban con opacidad 0 y,
          // hasta que el scroll disparaba la animación, dejaban un hueco blanco (revisión UX 2026-12-07, H5).
          if (tarjetas.length) {
            entrada.fromTo(tarjetas, { y: 24 }, { y: 0, stagger: 0.08 }, 0);
          }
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
