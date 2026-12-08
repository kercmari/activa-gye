import { useAuth } from '../../auth/AuthContext';
import PhaseGate from '../../components/PhaseGate';
import ListaHilos from '../../components/solicitudes/ListaHilos';
import { ProfesionalesPaciente } from '../../components/panel/ProfesionalesTab';
import PageHeader from '../../components/ui/PageHeader';
import { EmptyState, ErrorState, Loading } from '../../components/ui/States';
import { repo, type MyThread } from '../../data';
import { useAsync } from '../../components/profile/useAsync';

/**
 * «Solicitudes» (`/solicitudes`) del paciente: arriba «Tus profesionales» (pedir nutricionista o cita, antes en
 * Mi panel → Profesionales) y abajo todas sus conversaciones, en formato de chat.
 */
export default function SolicitudesPage() {
  const { session, loading: cargandoSesion } = useAuth();

  return (
    <>
      <PageHeader eyebrow="Tu cuenta" title="Solicitudes" />
      <section className="mx-auto max-w-6xl px-4 py-10">
        <PhaseGate phase={2} title="Solicitudes" back={{ to: '/', label: 'Volver al inicio' }}>
          {cargandoSesion ? (
            <Loading text="Cargando tus solicitudes…" />
          ) : !session ? (
            <EmptyState
              title="Ingresa para ver tus solicitudes."
              text="Las solicitudes y sus conversaciones son privadas."
              action={{ label: 'Ingresar', to: '/ingresar' }}
            />
          ) : session.profile.role === 'usuario' ? (
            <div className="space-y-12">
              <section aria-labelledby="tus-profesionales-titulo">
                <h2 id="tus-profesionales-titulo" className="display mb-6 text-2xl text-navy-900">Tus profesionales</h2>
                <ProfesionalesPaciente />
              </section>
              <section aria-labelledby="tus-conversaciones-titulo" className="mx-auto max-w-3xl">
                <h2 id="tus-conversaciones-titulo" className="display mb-6 text-2xl text-navy-900">Tus conversaciones</h2>
                <Bandeja />
              </section>
            </div>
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

/** Carga la bandeja del paciente con cargando, vacío, error y «Reintentar». */
function Bandeja() {
  const cargar = useAsync<MyThread[]>(() => repo.listMyThreads());

  if (cargar.status === 'loading') return <Loading text="Cargando tus solicitudes…" />;
  if (cargar.status === 'error') return <ErrorState message={cargar.message} onRetry={cargar.reload} />;
  if (cargar.data.length === 0) {
    return (
      <EmptyState
        title="Aún no has solicitado a ningún profesional."
        text="Elige un profesional en «Tus profesionales». Cuando pidas un nutricionista o tengas una cita, la verás aquí."
      />
    );
  }
  return <ListaHilos hilos={cargar.data} />;
}
