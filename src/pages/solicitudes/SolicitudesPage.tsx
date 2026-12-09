import { useAuth } from '../../auth/AuthContext';
import { usePhase } from '../../auth/SettingsContext';
import PhaseGate from '../../components/PhaseGate';
import ListaHilos from '../../components/solicitudes/ListaHilos';
import { ProfesionalesPaciente } from '../../components/panel/ProfesionalesTab';
import { suscripcionVigente } from '../../components/psicologia/acceso';
import PageHeader from '../../components/ui/PageHeader';
import { LinkButton } from '../../components/ui/Button';
import { EmptyState, ErrorState, Loading } from '../../components/ui/States';
import { repo, type MyThread } from '../../data';
import { useAsync } from '../../components/profile/useAsync';

/**
 * «Mensajes» (`/solicitudes`) del paciente: primero sus conversaciones y, abajo, «Tus profesionales».
 * Sin plan activo: una sola tarjeta con «Ver planes» (sin conversaciones ni franjas repetidas).
 */
export default function SolicitudesPage() {
  const { session, loading: cargandoSesion } = useAuth();

  return (
    <>
      <PageHeader title="Mensajes" compacto />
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

/** Paciente: decide entre la tarjeta «Ver planes» (sin plan) y la página completa (con plan). */
function MensajesPaciente() {
  const fase3 = usePhase(3);
  const sub = useAsync(() => repo.getMyPatientSubscription(), []);

  if (sub.status === 'loading') return <Loading text="Cargando tus mensajes…" />;
  if (sub.status === 'error') return <ErrorState message={sub.message} onRetry={sub.reload} />;

  if (!suscripcionVigente(sub.data)) {
    return (
      <section aria-labelledby="sin-plan-titulo" className="mx-auto max-w-xl rounded-[1.75rem] bg-white p-6 text-center shadow-xl shadow-navy-900/5 sm:p-8">
        <h2 id="sin-plan-titulo" className="display text-2xl text-navy-900">Aún no tienes mensajes</h2>
        <p className="mx-auto mt-3 max-w-md text-slate-600">
          {fase3 ? 'Con un plan escribes a tu nutricionista y agendas con un psicólogo.' : 'Con un plan escribes a tu nutricionista.'}
        </p>
        <div className="mt-6 flex justify-center">
          <LinkButton to="/mi-plan/suscripcion" variant="primary">Ver planes</LinkButton>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-12">
      <section aria-labelledby="tus-conversaciones-titulo" className="mx-auto max-w-3xl">
        <h2 id="tus-conversaciones-titulo" className="display mb-6 text-2xl text-navy-900">Tus conversaciones</h2>
        <Bandeja />
      </section>
      <section aria-labelledby="tus-profesionales-titulo">
        <h2 id="tus-profesionales-titulo" className="display mb-6 text-2xl text-navy-900">Tus profesionales</h2>
        <ProfesionalesPaciente />
      </section>
    </div>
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
