import { useRef } from 'react';
import { gsap, useGSAP, GSAP_EASE_MOVE, MOTION_OK } from '../../lib/motion';

/**
 * Marca de «cumplido» que se dibuja (stroke-dashoffset, 300 ms) solo cuando `animar` es true,
 * es decir, justo después de marcar el ítem. Al cargar la página ya aparece completa.
 * Con reducir movimiento queda en su estado final.
 */
export function CheckDibujado({ animar }: { animar: boolean }) {
  const scope = useRef<SVGSVGElement>(null);
  const trazo = useRef<SVGPathElement>(null);

  useGSAP(
    () => {
      if (!animar || !trazo.current) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo(trazo.current, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.3, ease: GSAP_EASE_MOVE });
      });
    },
    { scope, dependencies: [animar] },
  );

  return (
    <svg ref={scope} viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path ref={trazo} d="M3 8.5 6.5 12 13 4.5" pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={0} />
    </svg>
  );
}

export default CheckDibujado;
