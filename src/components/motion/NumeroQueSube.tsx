import { useRef } from 'react';
import { gsap, useGSAP, MOTION_OK } from '../../lib/motion';

/**
 * Número que, al SUBIR respecto del valor anterior de esta misma instancia, cuenta desde el valor anterior
 * en 600 ms. Al bajar, al montar o con reducir movimiento muestra el valor final de inmediato.
 * El texto final es el número exacto (`String(valor)`).
 */
export function NumeroQueSube({ valor }: { valor: number }) {
  const scope = useRef<HTMLSpanElement>(null);
  const visto = useRef<number | null>(null);

  useGSAP(
    () => {
      const desde = visto.current;
      visto.current = valor;
      const el = scope.current;
      if (!el || desde === null || valor <= desde) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        const cuenta = { n: desde };
        el.textContent = String(desde);
        gsap.to(cuenta, {
          n: valor,
          duration: 0.6,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = String(Math.round(cuenta.n));
          },
          onComplete: () => {
            el.textContent = String(valor);
          },
        });
      });
    },
    { scope, dependencies: [valor], revertOnUpdate: true },
  );

  return <span ref={scope}>{valor}</span>;
}

export default NumeroQueSube;
