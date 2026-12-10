import { Apple, ArrowDown, Brain } from 'lucide-react';
import { Link } from 'react-router';
import { usePhase } from '../auth/SettingsContext';
import { Button, LinkButton } from '../components/ui/Button';
import { usePanelProfesional } from '../auth/usePanelProfesional';
import Portada from '../components/layout/Portada';
import PortadaVideo from '../components/layout/PortadaVideo';
import EscenaInicio from '../components/home/EscenaInicio';
import GaleriaGuayaquil from '../components/home/GaleriaGuayaquil';

const SERVICIOS = [
  {
    to: '/nutricion',
    icon: Apple,
    title: 'Nutricionista',
    destino: 'Nutrición',
  },
  {
    to: '/psicologia',
    icon: Brain,
    title: 'Psicólogo',
    destino: 'Psicología',
  },
];

/** Inicio (`/`): portada «Vitalidad» y elección de servicio (Nutricionista, y Psicólogo con la fase 3 encendida). */
export default function HomePage() {
  const psicologiaActiva = usePhase(3);
  // Nutricionista o psicólogo: un botón a su panel y sin «Elige tu servicio» (es para pacientes).
  const panel = usePanelProfesional();
  const servicios = psicologiaActiva ? SERVICIOS : SERVICIOS.filter((servicio) => servicio.to !== '/psicologia');

  function bajarAServicios() {
    document.getElementById('servicios')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <EscenaInicio>
      {/* a. Portada con video */}
      <Portada
        apertura
        className="bg-navy-900 text-white flex min-h-[calc(100svh-4.25rem)] items-center"
        contenidoClassName="mx-auto w-full max-w-6xl px-4 pb-20 pt-14 md:pb-28 md:pt-24"
        medio={<PortadaVideo nombre="inicio-portada" className="object-[65%_center] opacity-50 md:opacity-100" />}
        velo={<div className="absolute inset-0 bg-gradient-to-r from-navy-900 via-navy-900/80 to-navy-900/10 md:from-35% md:via-navy-900/50 md:via-55% md:to-transparent" />}
        onBajar={panel ? undefined : bajarAServicios}
        flecha={!panel}
      >
          <p className="eyebrow !text-brand-blue">VITGO</p>
          <h1 data-portada="titulo" className="display mt-3 max-w-3xl break-words text-4xl text-white sm:text-5xl md:text-7xl">Vitalidad para tu cuerpo y tu mente</h1>
          <p data-portada="texto" className="mt-6 max-w-xl text-lg text-slate-300">
            {psicologiaActiva
              ? 'Acompañamiento de nutricionistas y psicólogos para que vivas con más energía y bienestar.'
              : 'Acompañamiento de nutricionistas para que vivas con más energía y bienestar.'}
          </p>
          <div data-portada="acciones" className="mt-8">
            {panel ? (
              <LinkButton to={panel} variant="primary" size="lg">Ir a mi panel</LinkButton>
            ) : (
              <Button variant="primary" size="lg" iconRight={ArrowDown} onClick={bajarAServicios}>
                Comenzar
              </Button>
            )}
          </div>
      </Portada>

      {/* b. Elegir servicio */}
      {/* Fondo a todo lo ancho: antes el fondo claro solo cubría el contenedor de 6xl y quedaba un recuadro con franjas azules a los lados. */}
      {panel ? null : (
      <section id="servicios" data-escena="servicios" className="w-full scroll-mt-20 bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        <h2 className="display text-center text-3xl text-navy-900 md:text-4xl">Elige tu servicio</h2>
        <div className={psicologiaActiva ? 'mt-8 grid gap-6 md:grid-cols-2' : 'mx-auto mt-8 grid max-w-md gap-6'}>
          {servicios.map((servicio) => {
            const Icon = servicio.icon;
            return (
              <Link
                key={servicio.to}
                data-escena="tarjeta"
                to={servicio.to}
                aria-label={`${servicio.title}: ir a ${servicio.destino}`}
                className="group flex flex-col items-center rounded-[1.75rem] bg-white p-8 text-center shadow-xl shadow-navy-900/5 transition-shadow hover:shadow-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-blue"
              >
                <span className="flex h-24 w-24 items-center justify-center rounded-3xl bg-sky-50 text-brand-blue">
                  <Icon className="h-12 w-12" aria-hidden="true" />
                </span>
                <h3 className="display mt-5 text-2xl text-navy-900">{servicio.title}</h3>
                <span aria-hidden="true" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-brand-orange px-8 font-bold text-white transition-colors group-hover:bg-brand-orange-dark">
                  Ir
                </span>
              </Link>
            );
          })}
        </div>

        <p role="note" className="mt-10 text-center text-sm text-slate-500">
          VITGO conecta pacientes con profesionales. No da diagnósticos ni consejos automáticos.
        </p>
        </div>
      </section>
      )}

      {/* c. Guayaquil en movimiento: video corto y fotos reales de lugares de la ciudad */}
      <GaleriaGuayaquil />
    </EscenaInicio>
  );
}
