import { Lock } from 'lucide-react';
import { Button, LinkButton } from '../ui/Button';
import type { Acceso } from './acceso';
import type { VistaPsicologo } from './vistas';

/** Iniciales: primera letra de las dos primeras palabras. */
function initials(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

interface Props {
  vista: VistaPsicologo;
  /** null mientras carga: no muestra botón todavía. */
  acceso: Acceso | null;
  /** «Tu psicólogo»: el de la última cita pedida. */
  preferido?: boolean;
  onAgendar?: () => void;
}

/** Tarjeta de un psicólogo. Sin WhatsApp: la cita se pide dentro de la app. */
export default function PsicologoCard({ vista, acceso, preferido = false, onAgendar }: Props) {
  const { nombre, especialidad, bio, stats } = vista;

  return (
    <article aria-label={nombre} className="overflow-hidden rounded-[2rem] bg-white shadow-xl shadow-navy-900/5">
      <div className="relative h-28 bg-gradient-to-br from-sky-100 via-sky-50 to-white">
        {preferido && !vista.demo ? (
          <span className="absolute left-4 top-4 rounded-full bg-brand-orange px-3 py-1 text-xs font-extrabold text-white shadow">
            Tu psicólogo
          </span>
        ) : null}
      </div>

      <div className="relative z-10 -mt-12 flex flex-col items-center px-6 pb-6 text-center">
        <div className="rounded-full bg-[conic-gradient(#f97316,#facc15,#22c55e,#3b82f6,#a855f7,#f97316)] p-[3px]">
          <div className="rounded-full bg-white p-[3px]">
            <div
              className="flex h-[90px] w-[90px] items-center justify-center rounded-full bg-sky-100 text-2xl font-extrabold text-navy-900"
              aria-hidden="true"
            >
              {initials(nombre)}
            </div>
          </div>
        </div>

        <h3 className="mt-4 text-xl font-extrabold text-navy-900">{nombre}</h3>
        {especialidad ? <p className="mt-1 text-slate-500">{especialidad}</p> : null}
        {bio ? <p className="mt-3 line-clamp-3 text-sm text-slate-600">{bio}</p> : null}

        <div className="mt-5 w-full rounded-2xl bg-slate-50 py-4">
          <dl className="grid grid-cols-2 divide-x divide-slate-200">
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse px-2">
                <dt className="text-xs text-slate-500">{stat.label}</dt>
                <dd className="text-lg font-extrabold text-navy-900">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-5 w-full">
          <Accion vista={vista} acceso={acceso} onAgendar={onAgendar} />
        </div>
      </div>
    </article>
  );
}

function Accion({ vista, acceso, onAgendar }: { vista: VistaPsicologo; acceso: Acceso | null; onAgendar?: () => void }) {
  if (vista.demo) {
    return (
      <button type="button" disabled className="w-full cursor-not-allowed rounded-full bg-slate-200 px-5 py-3 font-bold text-slate-500">
        Pronto disponible
      </button>
    );
  }
  if (acceso === null) return null;
  if (acceso === 'visitante') {
    return (
      <LinkButton to="/registro?tipo=paciente" variant="primary" className="w-full">
        <Lock className="mr-2 inline h-4 w-4" aria-hidden="true" />
        Suscríbete para agendar
      </LinkButton>
    );
  }
  if (acceso === 'sin-suscripcion') {
    return (
      <LinkButton to="/mi-plan/suscripcion" variant="primary" className="w-full">
        <Lock className="mr-2 inline h-4 w-4" aria-hidden="true" />
        Suscribirme
      </LinkButton>
    );
  }
  if (acceso === 'suscrito' || acceso === 'admin') {
    return (
      <Button variant="primary" className="w-full" onClick={onAgendar}>
        Agendar cita
      </Button>
    );
  }
  return <p className="text-sm font-semibold text-slate-500">Disponible para pacientes suscritos</p>;
}
