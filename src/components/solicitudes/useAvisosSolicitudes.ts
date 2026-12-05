import { useEffect, useState } from 'react';
import { repo } from '../../data';

/** Avisos que cuentan para el menú «Solicitudes»: de solicitudes de nutricionista y de citas. */
const KINDS_SOLICITUD = new Set(['solicitud', 'cita']);

/**
 * Cuenta los avisos sin leer de solicitudes y citas para el número del menú «Solicitudes».
 * Solo consulta cuando `enabled` es verdadero. Si falla, muestra 0 sin ruido.
 * `refreshKey` (p. ej. la ruta actual) vuelve a consultar al cambiar de página.
 */
export function useAvisosSolicitudes(enabled: boolean, refreshKey: string): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    (async () => {
      try {
        const avisos = await repo.listNotifications();
        const n = avisos.filter((a) => KINDS_SOLICITUD.has(a.kind) && a.read_at === null).length;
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

export default useAvisosSolicitudes;
