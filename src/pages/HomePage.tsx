import { Apple, ArrowDown, Brain } from 'lucide-react';
import { Link } from 'react-router';
import { usePhase } from '../auth/SettingsContext';
import { Button } from '../components/ui/Button';

const SERVICIOS = [
  {
    to: '/nutricion',
    icon: Apple,
    title: 'Nutricionista',
    text: 'Plan de comidas y rutinas según tu peso, edad y objetivo. Empieza con una semana gratis.',
    destino: 'Nutrición',
    cta: 'Ir a Nutrición →',
  },
  {
    to: '/psicologia',
    icon: Brain,
    title: 'Psicólogo',
    text: 'Acompañamiento emocional con psicólogos para tu bienestar mental.',
    destino: 'Psicología',
    cta: 'Ir a Psicología →',
  },
];

/** Inicio (`/`): portada «Vitalidad» y elección de servicio (Nutricionista, y Psicólogo con la fase 3 encendida). */
export default function HomePage() {
  const psicologiaActiva = usePhase(3);
  const servicios = psicologiaActiva ? SERVICIOS : SERVICIOS.filter((servicio) => servicio.to !== '/psicologia');

  function bajarAServicios() {
    document.getElementById('servicios')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <>
      {/* a. Portada con video */}
      <section className="relative overflow-hidden bg-navy-900 text-white flex min-h-[calc(100svh-4.25rem)] items-center">
        <video
          src="/video/inicio-portada.mp4"
          poster="/video/inicio-portada.jpg"
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-[65%_center] opacity-50 md:opacity-100"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-navy-900 via-navy-900/80 to-navy-900/10 md:from-35% md:via-navy-900/50 md:via-55% md:to-transparent" />
        <div className="relative mx-auto w-full max-w-6xl px-4 pb-20 pt-14 md:pb-28 md:pt-24">
          <p className="eyebrow !text-brand-blue">VITGO</p>
          <h1 className="display mt-3 max-w-3xl break-words text-4xl text-white sm:text-5xl md:text-7xl">Vitalidad para tu cuerpo y tu mente</h1>
          <p className="mt-6 max-w-xl text-lg text-slate-300">
            {psicologiaActiva
              ? 'Acompañamiento de nutricionistas y psicólogos para que vivas con más energía y bienestar.'
              : 'Acompañamiento de nutricionistas para que vivas con más energía y bienestar.'}
          </p>
          <div className="mt-8">
            <Button variant="primary" size="lg" iconRight={ArrowDown} onClick={bajarAServicios}>
              Comenzar
            </Button>
          </div>
        </div>
      </section>

      {/* b. Elegir servicio */}
      <section id="servicios" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12">
        <h2 className="display text-3xl text-navy-900">Elige tu servicio</h2>
        <div className={psicologiaActiva ? 'mt-8 grid gap-6 md:grid-cols-2' : 'mx-auto mt-8 grid max-w-md gap-6'}>
          {servicios.map((servicio) => {
            const Icon = servicio.icon;
            return (
              <Link
                key={servicio.to}
                to={servicio.to}
                aria-label={`${servicio.title}: ir a ${servicio.destino}`}
                className="group flex flex-col rounded-[1.75rem] bg-white p-8 shadow-xl shadow-navy-900/5 transition-shadow hover:shadow-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-blue"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-brand-blue">
                  <Icon className="h-7 w-7" aria-hidden="true" />
                </span>
                <h3 className="display mt-6 text-2xl text-navy-900">{servicio.title}</h3>
                <p className="mt-3 text-slate-600">{servicio.text}</p>
                <span className="mt-6 font-bold text-brand-orange group-hover:underline">{servicio.cta}</span>
              </Link>
            );
          })}
        </div>

        <p role="note" className="mt-10 rounded-2xl bg-slate-100 px-5 py-4 text-sm font-semibold text-slate-600">
          VITGO conecta pacientes con profesionales. No da diagnósticos ni consejos automáticos.
        </p>
      </section>
    </>
  );
}
