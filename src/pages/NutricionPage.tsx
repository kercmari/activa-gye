import { useRef } from 'react';
import { ArrowRight, ClipboardList, Flame, UserCheck } from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { usePhase } from '../auth/SettingsContext';
import { LinkButton } from '../components/ui/Button';
import Portada from '../components/layout/Portada';
import PortadaVideo from '../components/layout/PortadaVideo';
import { MOTION_OK, gsap, useGSAP } from '../lib/motion';

/**
 * Línea de los pasos (ronda 19, XY4). Una sola timeline con ScrollTrigger `scrub`: la línea crece con `power2.inOut`
 * entre el 25 % y el 75 % del bloque (scaleX en md+, scaleY en móvil) y cada ícono hace `scale .9→1` al llegar.
 * La línea es decorativa (aria-hidden) y va detrás de las tarjetas: solo se ve en los huecos entre ellas.
 */
function dibujarLinea(lista: HTMLElement, linea: HTMLElement, iconos: HTMLElement[], eje: 'scaleX' | 'scaleY') {
  const tl = gsap.timeline({
    scrollTrigger: { trigger: lista, start: 'top 80%', end: 'bottom 50%', scrub: true },
  });
  tl.fromTo(linea, { [eje]: 0 }, { [eje]: 1, duration: 0.5, ease: 'power2.inOut' }, 0.25);
  iconos.forEach((icono, i) => {
    const llega = 0.25 + (0.5 * i) / (iconos.length - 1);
    tl.fromTo(icono, { scale: 0.9 }, { scale: 1, duration: 0.1, ease: 'power2.out' }, llega);
  });
  // Duración fija de 1 para que el scroll recorra todo el rango aunque la última animación termine antes.
  tl.to({}, { duration: 0 }, 1);
  return tl;
}

/** Página de Nutrición (`/nutricion`). Con la fase 2 apagada solo aparece el paso de la ficha, sin «Próximamente». */
export default function NutricionPage() {
  const { session } = useAuth();
  const phase2 = usePhase(2);
  const listaRef = useRef<HTMLOListElement>(null);

  const steps = [
    { icon: ClipboardList, title: 'Llena tu ficha', text: 'Registra tus datos y una foto de referencia.' },
    ...(phase2
      ? [
          { icon: UserCheck, title: 'Un nutricionista acepta tu solicitud', text: 'Un profesional revisa tu ficha y te acompaña desde ese momento.' },
          { icon: Flame, title: 'Sigue tu calendario', text: 'Marca cada día cumplido y revisa tu avance con tu nutricionista.' },
        ]
      : []),
  ];

  // Con 1 paso no hay línea: no se crea nada. Con movimiento permitido, la línea se dibuja con el scroll.
  useGSAP(
    () => {
      const lista = listaRef.current;
      const linea = lista?.querySelector<HTMLElement>('[data-linea-pasos]');
      const iconos = Array.from(lista?.querySelectorAll<HTMLElement>('[data-paso-icono]') ?? []);
      if (!lista || !linea || iconos.length < 2) return;
      gsap.matchMedia().add(`${MOTION_OK} and (min-width: 768px)`, () => {
        dibujarLinea(lista, linea, iconos, 'scaleX');
      });
      gsap.matchMedia().add(`${MOTION_OK} and (max-width: 767px)`, () => {
        dibujarLinea(lista, linea, iconos, 'scaleY');
      });
    },
    { scope: listaRef, dependencies: [steps.length], revertOnUpdate: true },
  );

  return (
    <>
      {/* a. Portada con video */}
      <Portada
        className="bg-navy-900 text-white flex min-h-[calc(100svh-4.25rem)] items-center"
        contenidoClassName="mx-auto w-full max-w-6xl px-4 pb-20 pt-14 md:pb-28 md:pt-24"
        medio={<PortadaVideo nombre="nutricion-portada" className="object-[60%_center] opacity-50 md:opacity-100" />}
        velo={<div className="absolute inset-0 bg-gradient-to-r from-navy-900 via-navy-900/80 to-navy-900/10 md:from-35% md:via-navy-900/50 md:via-55% md:to-transparent" />}
      >
          <p className="eyebrow !text-brand-blue">Nutrición</p>
          <h1 data-portada="titulo" className="display mt-3 max-w-3xl break-words text-4xl text-white sm:text-5xl md:text-7xl">Acompañamiento nutricional</h1>
          <p data-portada="texto" className="mt-6 max-w-xl text-lg text-slate-300">
            VITGO conecta pacientes con nutricionistas. Recibe comidas y rutinas según tu peso, edad y objetivo.
          </p>
          <div data-portada="acciones" className="mt-8 flex flex-wrap gap-3">
            {session ? (
              <LinkButton to="/mi-plan/ficha" variant="primary" size="lg" iconRight={ArrowRight}>Ir a mi ficha</LinkButton>
            ) : (
              <>
                <LinkButton to="/registro?tipo=paciente" variant="primary" size="lg" iconRight={ArrowRight}>Soy paciente</LinkButton>
                <LinkButton to="/registro?tipo=nutricionista" variant="secondary" size="lg" onDark>Soy nutricionista</LinkButton>
              </>
            )}
          </div>
      </Portada>

      {/* b. Cómo funciona */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="display text-3xl text-navy-900">Cómo funciona</h2>
        <ol ref={listaRef} className={`relative mt-8 grid gap-6 ${steps.length > 1 ? 'md:grid-cols-3' : ''}`}>
          {steps.length > 1 && (
            <span
              aria-hidden="true"
              data-linea-pasos
              className="pointer-events-none absolute left-12 top-12 bottom-12 w-0.5 origin-top bg-brand-blue/50 md:bottom-auto md:right-12 md:h-0.5 md:w-auto md:origin-left"
            />
          )}
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <li key={step.title} className="relative rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
                <div className="flex items-center justify-between gap-3">
                  <span data-paso-icono className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-brand-blue">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="eyebrow text-slate-500">Paso {index + 1}</span>
                </div>
                <h3 className="display mt-5 text-xl text-navy-900">{step.title}</h3>
                <p className="mt-2 text-slate-600">{step.text}</p>
              </li>
            );
          })}
        </ol>

        <div className="mt-12 flex flex-col gap-4 rounded-[1.75rem] bg-white p-8 shadow-xl shadow-navy-900/5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="eyebrow text-brand-orange">Semana gratis</p>
            <h2 className="display mt-2 text-2xl text-navy-900">Empieza tu semana gratis</h2>
            <p className="mt-2 max-w-xl text-slate-600">
              7 días de comidas y rutinas armados por nutricionistas según tu peso, edad y objetivo.
            </p>
          </div>
          {session ? (
            <LinkButton to="/mi-plan/hoy" variant="primary" size="lg">Ir a mi semana gratis</LinkButton>
          ) : (
            <LinkButton to="/registro?tipo=paciente" variant="primary" size="lg">Empezar mi semana gratis</LinkButton>
          )}
        </div>

        <div className="mt-12 rounded-[1.75rem] bg-navy-900 p-8 text-white shadow-xl shadow-navy-900/10">
          <h2 className="display text-2xl text-white">Para nutricionistas</h2>
          <p className="mt-3 text-slate-200">Atiende pacientes desde tu panel. Tu cuenta se revisa antes de activarse.</p>
          <Link to="/contacto" className="mt-5 inline-block font-bold text-brand-orange hover:underline">
            Escríbenos para contratar
          </Link>
        </div>

        <p role="note" className="mt-10 rounded-2xl bg-slate-100 px-5 py-4 text-sm font-semibold text-slate-600">
          VITGO conecta pacientes con nutricionistas. No da diagnósticos ni consejos automáticos.
        </p>
      </section>
    </>
  );
}
