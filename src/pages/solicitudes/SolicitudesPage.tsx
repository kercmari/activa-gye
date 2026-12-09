import { Link } from 'react-router';
import { useAuth } from '../../auth/AuthContext';
import PhaseGate from '../../components/PhaseGate';
import ListaHilos from '../../components/solicitudes/ListaHilos';
import SinPlanCard from '../../components/solicitudes/SinPlanCard';
import { suscripcionVigente } from '../../components/psicologia/acceso';
import PageHeader from '../../components/ui/PageHeader';
import { EmptyState, ErrorState, Loading } from '../../components/ui/States';
import { repo, type MyThread } from '../../data';
import { useAsync } from '../../components/profile/useAsync';

/**
 * «Mensajes» (`/solicitudes`) del paciente: solo la lista de conversaciones, con un enlace a «Mis profesionales».
 * Sin plan activo: una sola tarjeta con «Ver planes».
 */
export default function SolicitudesPage() {
  const { session, loading: cargandoSesion } = useAuth();

  return (
    <>
      <PageHeader title="Mensajes" compacto>
        <Link to="/profesionales" className="mt-3 inline-block text-sm font-bold text-brand-blue underline-offset-4 hover:underline">
          Mis profesionales
        </Link>
      </PageHeader>
      <section className="mx-auto max-w-6xl px-4 py-10">
        <PhaseGate phase={2} title="Mensajes" back={{ to: '/', label: 'Volver al inicio' }}>
          {cargandoSesion ? (
            <Loading text="Cargando tus mensajes…" />
          ) : !session ? (
            <EmptyState
              title="Ingresa para ver tus mensajes."
              text="Las solicitudes y sus conversaciones son privadas."
              action={{ label: 'Ingresar', to: '/ingresar' }}
            />
          ) : session.profile.role === 'usuario' ? (
            <MensajesPaciente />
          ) : (
            <EmptyState
              title="Tus solicitudes están en tu panel."
              text="Las solicitudes para profesionales se ven en la bandeja de cada rol."
              action={{ label: 'Ir a mi panel', to: session.profile.role === 'admin' ? '/admin/solicitudes' : session.profile.role === 'nutricionista' ? '/nutri/solicitudes' : '/psico' }}
            />
          )}
        </PhaseGate>
      </section>
    </>
  );
}

/** Paciente: decide entre la tarjeta «Ver planes» (sin plan) y la lista de conversaciones (con plan). */
function MensajesPaciente() {
  const sub = useAsync(() => repo.getMyPatientSubscription(), []);

  if (sub.status === 'loading') return <Loading text="Cargando tus mensajes…" />;
  if (sub.status === 'error') return <ErrorState message={sub.message} onRetry={sub.reload} />;
  if (!suscripcionVigente(sub.data)) return <SinPlanCard />;

  return (
    <section aria-labelledby="tus-conversaciones-titulo" className="mx-auto max-w-3xl">
      <h2 id="tus-conversaciones-titulo" className="sr-only">Tus conversaciones</h2>
      <Bandeja />
    </section>
  );
}

/** Carga la bandeja del paciente con cargando, vacío, error y «Reintentar». */
function Bandeja() {
  const cargar = useAsync<MyThread[]>(() => repo.listMyThreads());

  if (cargar.status === 'loading') return <Loading text="Cargando tus conversaciones…" />;
  if (cargar.status === 'error') return <ErrorState message={cargar.message} onRetry={cargar.reload} />;
  if (cargar.data.length === 0) {
    return <p className="text-sm font-semibold text-slate-500">Aún no tienes conversaciones.</p>;
  }
  return <ListaHilos hilos={cargar.data} />;
}
