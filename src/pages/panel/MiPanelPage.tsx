import { Navigate, useSearchParams } from 'react-router';
import { useAuth } from '../../auth/AuthContext';

/**
 * «Mi panel» ya no es una pantalla: todo el espacio del paciente vive en Mi plan (revisión UX 2026-12-07, fase C).
 * La ruta se conserva para los enlaces viejos (correos, avisos, marcadores) y lleva a la pestaña equivalente.
 */
export function destinoMiPanel(role: string | undefined, tab: string | null): string {
  if (role === 'psicologo') return '/psico';
  if (role === 'nutricionista') return '/nutri';
  if (role === 'admin') return '/admin/citas';
  switch (tab) {
    case 'calendario':
      return '/mi-plan/progreso';
    case 'pagos':
      return '/mi-plan/suscripcion';
    case 'profesionales':
    case 'nutricionista':
      return '/solicitudes';
    default:
      return '/mi-plan/ficha';
  }
}

export default function MiPanelPage() {
  const { session } = useAuth();
  const [params] = useSearchParams();
  if (!session) return null;
  // Los demás parámetros (si los hubiera) se conservan; «tab» ya no hace falta.
  const resto = new URLSearchParams(params);
  resto.delete('tab');
  const query = resto.toString();
  const destino = destinoMiPanel(session.profile.role, params.get('tab'));
  return <Navigate to={query ? `${destino}?${query}` : destino} replace />;
}
