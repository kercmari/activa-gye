import type { ReactNode } from 'react';
import { useRef } from 'react';
import { gsap, useGSAP, GSAP_EASE_MOVE, MOTION_OK } from '../../lib/motion';

/**
 * Entrada de 250 ms (opacity + blur 2px → nítido) para un bloque que acaba de cambiar de estado.
 * Hay que darle una `key` distinta a cada estado en el padre para que se monte de nuevo.
 * Con reducir movimiento aparece de inmediato.
 */
export function Crossfade({ children }: { children: ReactNode }) {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo(
          scope.current,
          { opacity: 0, filter: 'blur(2px)' },
          { opacity: 1, filter: 'blur(0px)', duration: 0.25, ease: GSAP_EASE_MOVE, clearProps: 'filter' },
        );
      });
    },
    { scope },
  );

  return <div ref={scope}>{children}</div>;
}

export default Crossfade;
