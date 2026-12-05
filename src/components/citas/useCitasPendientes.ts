import { useEffect, useState } from 'react';
import { repo } from '../../data';

/**
 * Cuenta las solicitudes de cita pendientes del profesional para el contador del menú.
 * Solo consulta cuando `enabled` es verdadero (rol y fase correctos). Si falla, muestra 0 sin ruido.
 * `refreshKey` (p. ej. la ruta actual) vuelve a consultar al cambiar de página.
 */
export function useCitasPendientes(enabled: boolean, refreshKey: string): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    (async () => {
      try {
        const n = await repo.pendingAppointmentsCount();
        if (alive) setCount(n);
      } catch {
        if (alive) setCount(0);
      }
    })();
    return () => {
      alive = false;
    };
  }, [enabled, refreshKey]);

  return enabled ? count : 0;
}

export default useCitasPendientes;
