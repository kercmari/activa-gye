import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { usePanelProfesional } from '../auth/usePanelProfesional';
import { LinkButton } from '../components/ui/Button';
import Portada from '../components/layout/Portada';
import PortadaVideo from '../components/layout/PortadaVideo';

/**
 * Página de Nutrición (`/nutricion`): directo al grano, un solo botón «Empezar mi semana gratis».
 * Sin sesión lleva al registro de paciente; con sesión lleva a Hoy (si falta la ficha, Hoy la pide).
 * Nutricionista o psicólogo: «Ir a mi panel» en vez de la semana gratis (es para pacientes).
 */
export default function NutricionPage() {
  const { session } = useAuth();
  const panel = usePanelProfesional();

  return (
    <Portada
      className="bg-navy-900 text-white flex min-h-[calc(100svh-4.25rem)] items-center"
      contenidoClassName="mx-auto w-full max-w-6xl px-4 pb-20 pt-14 md:pb-28 md:pt-24"
      medio={<PortadaVideo nombre="nutricion-portada" className="object-[60%_center] opacity-50 md:opacity-100" />}
      velo={<div className="absolute inset-0 bg-gradient-to-r from-navy-900 via-navy-900/80 to-navy-900/10 md:from-35% md:via-navy-900/50 md:via-55% md:to-transparent" />}
    >
      <p className="eyebrow !text-brand-blue">Nutrición</p>
      <h1 data-portada="titulo" className="display mt-3 max-w-3xl break-words text-4xl text-white sm:text-5xl md:text-7xl">Acompañamiento nutricional</h1>
      <p data-portada="texto" className="mt-6 max-w-xl text-lg text-slate-300">7 días de comidas y rutinas para ti, gratis.</p>
      <div data-portada="acciones" className="mt-8">
        {panel ? (
          <LinkButton to={panel} variant="primary" size="lg" iconRight={ArrowRight}>Ir a mi panel</LinkButton>
        ) : (
          <LinkButton to={session ? '/mi-plan/hoy' : '/registro?tipo=paciente'} variant="primary" size="lg" iconRight={ArrowRight}>
            Empezar mi semana gratis
          </LinkButton>
        )}
      </div>
      {session ? null : (
        <p className="mt-6 text-sm text-slate-300">
          <Link to="/registro?tipo=nutricionista" className="font-bold text-white underline-offset-4 hover:underline">
            Soy nutricionista
          </Link>
        </p>
      )}
      <p role="note" className="mt-10 max-w-xl text-xs text-slate-400">
        VITGO conecta pacientes con nutricionistas. No da diagnósticos ni consejos automáticos.
      </p>
    </Portada>
  );
}
