import { useCallback, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useAuth } from '../../auth/AuthContext';
import PhaseGate from '../../components/PhaseGate';
import { claveHilo, useEsEscritorio } from '../../components/solicitudes/chatEscritorio';
import ListaHilos from '../../components/solicitudes/ListaHilos';
import SinPlanCard from '../../components/solicitudes/SinPlanCard';
import { suscripcionVigente } from '../../components/psicologia/acceso';
import PageHeader from '../../components/ui/PageHeader';
import { EmptyState, ErrorState, Loading } from '../../components/ui/States';
import { repo, type MyThread } from '../../data';
import { useAsync } from '../../components/profile/useAsync';
import { ContenidoCita } from '../citas/CitaPage';
import { ContenidoSolicitud } from './SolicitudPage';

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
      <section className="mx-auto max-w-6xl px-4 py-10 md:pb-4">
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

/** Paciente: decide entre la tarjeta «Ver planes» (sin plan) y las conversaciones (con plan). */
function MensajesPaciente() {
  const sub = useAsync(() => repo.getMyPatientSubscription(), []);

  if (sub.status === 'loading') return <Loading text="Cargando tus mensajes…" />;
  if (sub.status === 'error') return <ErrorState message={sub.message} onRetry={sub.reload} />;
  if (!suscripcionVigente(sub.data)) return <SinPlanCard />;

  return (
    <section aria-labelledby="tus-conversaciones-titulo">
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
  return <Conversaciones hilos={cargar.data} />;
}

/**
 * Lista a la izquierda y, en escritorio, la conversación elegida a la derecha (`?chat=solicitud:<id>` o `cita:<id>`).
 * En celular solo la lista: cada fila abre su página completa.
 */
function Conversaciones({ hilos }: { hilos: MyThread[] }) {
  const escritorio = useEsEscritorio();
  const [params, setParams] = useSearchParams();
  const chat = params.get('chat');
  const seleccionado = hilos.find((hilo) => claveHilo(hilo) === chat) ?? null;
  const primero = hilos[0];

  const elegir = useCallback((hilo: MyThread) => {
    setParams((prev) => {
      const nuevo = new URLSearchParams(prev);
      nuevo.set('chat', claveHilo(hilo));
      return nuevo;
    });
  }, [setParams]);

  // En escritorio, sin chat elegido (o con uno que ya no existe), abre el primero sin dejar historial.
  useEffect(() => {
    if (!escritorio || !primero || seleccionado) return;
    setParams((prev) => {
      const nuevo = new URLSearchParams(prev);
      nuevo.set('chat', claveHilo(primero));
      return nuevo;
    }, { replace: true });
  }, [escritorio, primero, seleccionado, setParams]);

  return (
    <div className="overflow-hidden rounded-[1.5rem] bg-white shadow-xl shadow-navy-900/5 md:grid md:h-[calc(100dvh-16rem)] md:grid-cols-[22rem_1fr] md:grid-rows-[minmax(0,1fr)]">
      <div className="min-h-0 overflow-y-auto md:border-r md:border-slate-100">
        {hilos.length === 0 ? (
          <p className="px-5 py-6 text-sm font-semibold text-slate-500">Aún no tienes conversaciones.</p>
        ) : (
          <ListaHilos enPanel hilos={hilos} activo={seleccionado ? claveHilo(seleccionado) : null} onElegir={elegir} />
        )}
      </div>

      {escritorio ? (
        <section aria-label="Conversación seleccionada" className="flex min-h-0 flex-col">
          {seleccionado ? (
            <div key={claveHilo(seleccionado)} className="flex min-h-0 flex-1 flex-col">
              {seleccionado.type === 'solicitud'
                ? <ContenidoSolicitud id={seleccionado.id} embebido />
                : <ContenidoCita id={seleccionado.id} embebido />}
            </div>
          ) : (
            <div className="grid flex-1 place-items-center p-6">
              <p className="text-sm font-semibold text-slate-500">Elige una conversación</p>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
