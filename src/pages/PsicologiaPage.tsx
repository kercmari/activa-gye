import { useRef } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import PhaseGate from '../components/PhaseGate';
import ListaPsicologos from '../components/psicologia/ListaPsicologos';
import { useAcceso, type Acceso } from '../components/psicologia/acceso';
import { usePanelProfesional } from '../auth/usePanelProfesional';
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
      {/* a. Portada con video y un solo botón */}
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
            <AccionPrincipal acceso={acceso} onVer={empezar} />
          </div>
      </Portada>
      <p className="mx-auto max-w-6xl px-4 pt-2 text-right text-xs text-slate-500">
        Foto de portada:{' '}
        <a href="https://commons.wikimedia.org/wiki/File:Bosque_Cerro_Blanco,_Ecuador.jpg" target="_blank" rel="noopener noreferrer" className="underline">Crotopaxi</a>
        ,{' '}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer" className="underline">CC BY-SA 4.0</a>
      </p>

      {/* b. Lista de psicólogos (siempre visible) */}
      <section
        id="psicologos"
        ref={listaRef}
        tabIndex={-1}
        aria-labelledby="psicologos-titulo"
        className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 outline-none"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="psicologos-titulo" className="display text-3xl text-navy-900">
            Psicólogos disponibles
          </h2>
          {acceso === 'suscrito' || acceso === 'admin' ? (
            <Link to="/solicitudes" className="font-bold text-brand-blue hover:underline">Ver todas mis citas →</Link>
          ) : null}
        </div>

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

/** El único botón de la portada, según quién entra: crear cuenta, suscribirse, ver sus citas, ir a su panel (profesionales) o bajar a la lista. */
function AccionPrincipal({ acceso, onVer }: { acceso: Acceso | null; onVer: () => void }) {
  const panel = usePanelProfesional();
  if (panel) {
    return <LinkButton to={panel} variant="primary" size="lg" iconRight={ArrowRight}>Ir a mi panel</LinkButton>;
  }
  if (acceso === 'visitante') {
    return <LinkButton to="/registro?tipo=paciente" variant="primary" size="lg" iconRight={ArrowRight}>Crear mi cuenta</LinkButton>;
  }
  if (acceso === 'sin-suscripcion') {
    return <LinkButton to="/mi-plan/suscripcion" variant="primary" size="lg" iconRight={ArrowRight}>Suscribirme</LinkButton>;
  }
  if (acceso === 'suscrito' || acceso === 'admin') {
    // Baja al panel de abajo: ahí elige psicólogo y pide la cita (o abre todas sus citas).
    return <Button variant="primary" size="lg" iconRight={ArrowDown} onClick={onVer}>Pedir mi cita</Button>;
  }
  return (
    <Button variant="primary" size="lg" iconRight={ArrowDown} onClick={onVer}>
      Ver psicólogos
    </Button>
  );
}
