import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import PhaseGate from '../components/PhaseGate';
import PsicologoCard from '../components/psicologia/PsicologoCard';
import { PSICOLOGOS_DEMO } from '../data/psicologos';

/** Página de Psicología (`/psicologia`), visible solo con la fase 3 encendida. Demo: los perfiles son fijos y ficticios. */
export default function PsicologiaPage() {
  return (
    <PhaseGate phase={3} title="Psicología" back={{ to: '/', label: 'Volver al inicio' }}>
      <PsicologiaContenido />
    </PhaseGate>
  );
}

function PsicologiaContenido() {
  const [mostrar, setMostrar] = useState(false);
  const listaRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (mostrar && listaRef.current && typeof listaRef.current.scrollIntoView === 'function') {
      listaRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [mostrar]);

  return (
    <>
      {/* a. Portada con video */}
      <section className="relative flex min-h-[60svh] items-end overflow-hidden bg-navy-900 text-white md:min-h-[75svh]">
        <video
          src="/video/psicologia-portada.mp4"
          poster="/video/psicologia-portada.jpg"
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-900 via-navy-900/70 to-navy-900/20" />
        <div className="relative mx-auto w-full max-w-6xl px-4 pb-16 md:pb-24">
          <p className="eyebrow !text-brand-blue">Psicología</p>
          <h1 className="display mt-3 max-w-3xl break-words text-4xl text-white sm:text-5xl md:text-7xl">
            Tu bienestar emocional también cuenta
          </h1>
          <p className="mt-6 max-w-xl text-lg text-slate-300">Psicólogos que te acompañan paso a paso.</p>
        </div>
      </section>

      {/* b. Empezar */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-col gap-4 rounded-[1.75rem] bg-white p-8 shadow-xl shadow-navy-900/5 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="display text-3xl text-navy-900">Empieza hoy</h2>
            <p className="mt-2 max-w-xl text-slate-600">Conoce a los psicólogos de VITGO y elige con quién quieres hablar.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (mostrar) listaRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
              else setMostrar(true);
            }}
            className="inline-flex items-center justify-center rounded-2xl bg-brand-orange px-7 py-4 text-base font-extrabold text-white shadow-lg shadow-brand-orange/30 transition-colors hover:bg-brand-orange-dark"
          >
            Empezar
          </button>
        </div>
      </section>

      {/* c. Lista de psicólogos */}
      {mostrar ? (
        <section id="psicologos" ref={listaRef} className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-16">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="display text-3xl text-navy-900">Psicólogos disponibles</h2>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">Perfiles de demostración</span>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {PSICOLOGOS_DEMO.map((psicologo) => (
              <PsicologoCard key={psicologo.id} psicologo={psicologo} />
            ))}
          </div>
        </section>
      ) : null}

      <div className="mx-auto max-w-6xl px-4 pb-12">
        <Link to="/" className="font-bold text-navy-900 hover:underline">
          ← Volver al inicio
        </Link>
      </div>
    </>
  );
}
