import type { CareThread } from '../../data';
import Badge from '../ui/Badge';
import { estadoSolicitud } from './etiquetas';

interface Props {
  hilo: CareThread;
  /** Quién mira la página: cambia lo que dice la cabecera. */
  miRol: 'usuario' | 'nutricionista' | 'admin';
}

/** Cabecera de la solicitud: el paciente, el nutricionista (si hay) y el estado. */
export default function EncabezadoSolicitud({ hilo, miRol }: Props) {
  const estado = estadoSolicitud(hilo.status);
  const titulo = miRol === 'usuario'
    ? hilo.nutritionist?.full_name ?? 'Nutricionista por asignar'
    : hilo.patient.full_name;
  const etiqueta = miRol === 'usuario' ? 'Tu nutricionista' : 'Paciente';
  const inicial = (titulo.trim().charAt(0) || '?').toUpperCase();

  return (
    <header className="rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5 md:p-6">
      <div className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-blue text-xl font-extrabold text-white"
        >
          {inicial}
        </span>
        <div className="min-w-0">
          <p className="eyebrow text-brand-orange">{etiqueta}</p>
          <h1 className="display break-words text-2xl text-navy-900 md:text-3xl">{titulo}</h1>
        </div>
      </div>
      <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="font-bold text-slate-500">Tipo</dt>
          <dd className="font-semibold text-navy-900">Solicitud a nutricionista</dd>
        </div>
        <div>
          <dt className="font-bold text-slate-500">Estado</dt>
          <dd><Badge tone={estado.tone}>{estado.label}</Badge></dd>
        </div>
        {miRol === 'admin' && hilo.nutritionist ? (
          <div>
            <dt className="font-bold text-slate-500">Nutricionista</dt>
            <dd className="font-semibold text-navy-900">{hilo.nutritionist.full_name}</dd>
          </div>
        ) : null}
      </dl>
    </header>
  );
}
