import { useAuth } from '../auth/AuthContext';
import PhaseGate from '../components/PhaseGate';
import SinPlanCard from '../components/solicitudes/SinPlanCard';
import { ProfesionalesPaciente } from '../components/panel/ProfesionalesTab';
import { suscripcionVigente } from '../components/psicologia/acceso';
import { useAsync } from '../components/profile/useAsync';
import PageHeader from '../components/ui/PageHeader';
import { EmptyState, ErrorState, Loading } from '../components/ui/States';
import { repo } from '../data';

/** «Mis profesionales» (`/profesionales`, solo paciente): nutricionista, psicólogos, citas y seguimiento de la atención. */
export default function MisProfesionalesPage() {
  const { session, loading: cargandoSesion } = useAuth();

  return (
    <>
      <PageHeader title="Mis profesionales" compacto />
      <section className="mx-auto max-w-6xl px-4 py-10">
        <PhaseGate phase={2} title="Mis profesionales" back={{ to: '/', label: 'Volver al inicio' }}>
          {cargandoSesion ? (
            <Loading text="Cargando tus profesionales…" />
          ) : !session ? (
            <EmptyState
              title="Ingresa para ver tus profesionales."
              text="Tu atención y tus citas son privadas."
              action={{ label: 'Ingresar', to: '/ingresar' }}
            />
          ) : session.profile.role === 'usuario' ? (
            <ProfesionalesDelPaciente />
          ) : (
            <EmptyState
              title="Esta página es para pacientes."
              text="Tus citas y tu atención se ven en tu panel."
              action={{ label: 'Ir a mi panel', to: session.profile.role === 'admin' ? '/admin/solicitudes' : session.profile.role === 'nutricionista' ? '/nutri/solicitudes' : '/psico' }}
            />
          )}
        </PhaseGate>
      </section>
    </>
  );
}

/** Con plan activo, la lista de profesionales; sin plan, la tarjeta «Ver planes». */
function ProfesionalesDelPaciente() {
  const sub = useAsync(() => repo.getMyPatientSubscription(), []);

  if (sub.status === 'loading') return <Loading text="Cargando tus profesionales…" />;
  if (sub.status === 'error') return <ErrorState message={sub.message} onRetry={sub.reload} />;
  if (!suscripcionVigente(sub.data)) return <SinPlanCard />;

  return <ProfesionalesPaciente />;
}
