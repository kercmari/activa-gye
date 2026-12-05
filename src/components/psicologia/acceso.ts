import { repo, type PatientSubscription } from '../../data';
import { useAuth } from '../../auth/AuthContext';
import { useAsync } from '../profile/useAsync';

/** Qué puede hacer la persona con los psicólogos: visitante, paciente sin o con suscripción, o alguien sin acceso a citas. */
export type Acceso = 'visitante' | 'sin-suscripcion' | 'suscrito' | 'admin' | 'sin-acceso';

/** Suscripción activa y vigente (current_period_end en el futuro). */
export function suscripcionVigente(sub: PatientSubscription | null, ahora: number = Date.now()): boolean {
  if (sub?.status !== 'activa' || !sub.current_period_end) return false;
  return Date.parse(sub.current_period_end) > ahora;
}

type Estado = { acceso: Acceso | null; status: 'loading' | 'ok' | 'error'; message?: string; reload: () => void };

/** Acceso de la persona conectada. `acceso` es null mientras carga la sesión o la suscripción. */
export function useAcceso(): Estado {
  const { session, loading } = useAuth();
  const paciente = !loading && session?.profile.role === 'usuario';
  const sub = useAsync(
    () => (paciente ? repo.getMyPatientSubscription() : Promise.resolve(null)),
    [paciente, session?.user.id],
  );

  if (loading) return { acceso: null, status: 'loading', reload: sub.reload };
  if (!session) return { acceso: 'visitante', status: 'ok', reload: sub.reload };
  // La administración pide citas a cualquier profesional sin plan (migración 35).
  if (session.profile.role === 'admin') return { acceso: 'admin', status: 'ok', reload: sub.reload };
  if (!paciente) return { acceso: 'sin-acceso', status: 'ok', reload: sub.reload };
  if (sub.status === 'loading') return { acceso: null, status: 'loading', reload: sub.reload };
  if (sub.status === 'error') return { acceso: null, status: 'error', message: sub.message, reload: sub.reload };
  return { acceso: suscripcionVigente(sub.data) ? 'suscrito' : 'sin-suscripcion', status: 'ok', reload: sub.reload };
}
