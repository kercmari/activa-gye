import type { CareThread } from '../../data';
import FotoPersona from '../profile/FotoPersona';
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
  const fotoPath = miRol === 'usuario' ? hilo.nutritionist?.avatar_url : hilo.patient.avatar_url;
  const etiqueta = miRol === 'usuario' ? 'Tu nutricionista' : 'Paciente';

  return (
    <header className="rounded-2xl bg-white p-3 shadow-sm md:px-4">
      <div className="flex items-center gap-3">
        <FotoPersona
          path={fotoPath}
          nombre={titulo}
          className="h-10 w-10 shrink-0 rounded-full bg-brand-blue text-base font-extrabold text-white"
        />
        <div className="min-w-0 flex-1">
          <p className="sr-only">{etiqueta}</p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h1 className="display break-words text-lg text-navy-900">{titulo}</h1>
            <Badge tone={estado.tone}>{estado.label}</Badge>
          </div>
          <dl className="flex flex-wrap gap-x-1.5 text-sm text-slate-600">
            <dt className="sr-only">Tipo</dt>
            <dd>Solicitud a nutricionista</dd>
            {miRol === 'admin' && hilo.nutritionist ? (
              <>
                <dd aria-hidden="true">·</dd>
                <dt className="sr-only">Nutricionista</dt>
                <dd>{hilo.nutritionist.full_name}</dd>
              </>
            ) : null}
          </dl>
        </div>
      </div>
    </header>
  );
}
