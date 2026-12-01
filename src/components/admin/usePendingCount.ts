import { useEffect, useState } from 'react';
import { repo } from '../../data';

/**
 * Cuántas cosas esperan aprobación: suscripciones pendientes más solicitudes de nutricionista pendientes.
 * Devuelve null mientras carga o si falla: el contador es un extra y nunca bloquea el menú.
 */
export function usePendingCount(enabled: boolean): number | null {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    // Promise.resolve().then: un error síncrono de repo también termina en el catch.
    Promise.resolve()
      .then(() => Promise.all([repo.adminSubscriptionsOverview(), repo.adminPendingNutritionists()]))
      .then(([overview, nutris]) => { if (alive) setCount(overview.pending.length + nutris.length); })
      .catch(() => { if (alive) setCount(null); });
    return () => { alive = false; };
  }, [enabled]);

  return count;
}
