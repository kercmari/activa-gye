import { useRef } from 'react';
import { gsap, useGSAP, GSAP_EASE_MOVE, MOTION_OK } from '../../lib/motion';

export interface BarraProgresoProps {
  /** Lo que queda (valor de aria-valuenow). */
  restantes: number;
  /** Cupo total (valor de aria-valuemax). Con 0 no se muestra la barra. */
  total: number;
  /** Nombre accesible de la barra. */
  etiqueta: string;
}

/**
 * Barra de recetas: se llena con scaleX desde 0 hasta restantes/total en 500 ms al montar.
 * Estado final inline (sin JS se ve completa); con reducir movimiento no hay tween.
 */
export function BarraProgreso({ restantes, total, etiqueta }: BarraProgresoProps) {
  const scope = useRef<HTMLDivElement>(null);
  const relleno = useRef<HTMLDivElement>(null);
  const proporcion = total > 0 ? Math.min(1, Math.max(0, restantes / total)) : 0;

  useGSAP(
    () => {
      if (total <= 0) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo(relleno.current, { scaleX: 0 }, { scaleX: proporcion, duration: 0.5, ease: GSAP_EASE_MOVE });
      });
    },
    { scope, dependencies: [proporcion, total] },
  );

  if (total <= 0) return null;

  return (
    <div ref={scope} className="mt-3">
      <div
        role="progressbar"
        aria-label={etiqueta}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={restantes}
        className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
      >
        <div ref={relleno} className="h-full origin-left rounded-full bg-brand-orange" style={{ transform: `scaleX(${proporcion})` }} />
      </div>
    </div>
  );
}

export default BarraProgreso;
