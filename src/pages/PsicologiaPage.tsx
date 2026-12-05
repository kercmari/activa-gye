import { useRef, type ReactNode } from 'react';
import { ArrowDown } from 'lucide-react';
import { Link } from 'react-router';
import PhaseGate from '../components/PhaseGate';
import ListaPsicologos from '../components/psicologia/ListaPsicologos';
import { useAcceso } from '../components/psicologia/acceso';
import { Button, LinkButton } from '../components/ui/Button';
import { ErrorState } from '../components/ui/States';
import Portada from '../components/layout/Portada';
import PortadaVideo from '../components/layout/PortadaVideo';

/** Página de Psicología (`/psicologia`), visible solo con la fase 3 encendida. Demo: los perfiles son fijos y ficticios. */
export default function PsicologiaPage() {
  return (
    <PhaseGate phase={3} title="Psicología" back={{ to: '/', label: 'Volver al inicio' }}>
      <PsicologiaContenido />
    </PhaseGate>
  );
}

function PsicologiaContenido() {
  const listaRef = useRef<HTMLElement | null>(null);
  const { acceso, status, message, reload } = useAcceso();

  function empezar() {
    const lista = listaRef.current;
    if (!lista) return;
    lista.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    lista.focus({ preventScroll: true });
  }

  return (
    <>
      {/* a. Portada con video y botón Empezar */}
      <Portada
        className="flex min-h-[60svh] items-end bg-navy-900 text-white md:min-h-[75svh]"
        contenidoClassName="mx-auto w-full max-w-6xl px-4 pb-16 md:pb-24"
        medio={<PortadaVideo nombre="psicologia-portada" />}
        velo={<div className="absolute inset-0 bg-gradient-to-t from-navy-900 via-navy-900/70 to-navy-900/20" />}
        onBajar={empezar}
      >
          <p className="eyebrow !text-white">Psicología</p>
          <h1 data-portada="titulo" className="display mt-3 max-w-3xl break-words text-4xl text-white sm:text-5xl md:text-7xl">
            Tu bienestar emocional también cuenta
          </h1>
          <p data-portada="texto" className="mt-6 max-w-xl text-lg text-slate-300">Psicólogos que te acompañan paso a paso.</p>
          <div data-portada="acciones" className="mt-8">
            <Button variant="primary" size="lg" iconRight={ArrowDown} onClick={empezar}>
              Empezar
            </Button>
          </div>
      </Portada>

      {/* b. Lista de psicólogos (siempre visible) */}
      <section
        id="psicologos"
        ref={listaRef}
        tabIndex={-1}
        aria-labelledby="psicologos-titulo"
        className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 outline-none"
      >
        <h2 id="psicologos-titulo" className="display text-3xl text-navy-900">
          Psicólogos disponibles
        </h2>

        {acceso === 'visitante' || acceso === 'sin-suscripcion' ? (
          <Franja texto="Elige tu psicólogo y agenda citas con tu suscripción">
            {acceso === 'visitante' ? (
              <LinkButton to="/registro?tipo=paciente" variant="primary">Suscríbete para agendar</LinkButton>
            ) : (
              <LinkButton to="/mi-panel?tab=pagos" variant="primary">Suscribirme</LinkButton>
            )}
          </Franja>
        ) : null}
        {acceso === 'suscrito' ? (
          <Franja texto="Tu suscripción está activa: agenda una cita con el psicólogo que elijas">
            <LinkButton to="/mi-panel?tab=profesionales" variant="primary">Ver mis citas</LinkButton>
          </Franja>
        ) : null}
        {acceso === 'admin' ? (
          <Franja texto="Como administración puedes pedir citas a cualquier psicólogo, sin plan">
            <LinkButton to="/mi-panel?tab=profesionales" variant="primary">Ver mis citas</LinkButton>
          </Franja>
        ) : null}
        {status === 'error' ? <div className="mt-6"><ErrorState message={message ?? ''} onRetry={reload} /></div> : null}

        <div className="mt-8">
          <ListaPsicologos acceso={acceso} />
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pb-12">
        <Link to="/" className="font-bold text-navy-900 hover:underline">
          ← Volver al inicio
        </Link>
      </div>
    </>
  );
}

/** Franja con un texto y un botón que lleva a la acción (suscribirse, ver mis citas). */
function Franja({ texto, children }: { texto: string; children: ReactNode }) {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
      <p className="font-extrabold text-navy-900">{texto}</p>
      {children}
    </div>
  );
}
