import type { AppointmentSummary, CitaEstado } from '../../data';
import Badge, { type BadgeTone } from '../ui/Badge';

const ESTADO: Record<CitaEstado, { label: string; tone: BadgeTone }> = {
  pendiente: { label: 'Pendiente', tone: 'orange' },
  aprobada: { label: 'Aprobada', tone: 'green' },
  rechazada: { label: 'Rechazada', tone: 'slate' },
  cancelada: { label: 'Cancelada', tone: 'slate' },
};

/** "lunes 7 de diciembre" a partir de 'AAAA-MM-DD' (sin desfase de zona horaria). */
function fechaLarga(fecha: string): string {
  const [y, m, d] = fecha.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' });
}

function horaAprobada(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' });
}

interface Props {
  cita: AppointmentSummary;
}

/** Cabecera de la cita: quién es la otra persona, qué tipo, cuándo, cómo y en qué estado está. */
export default function EncabezadoCita({ cita }: Props) {
  const estado = ESTADO[cita.status];
  const inicial = cita.other_name.trim().charAt(0).toUpperCase() || '?';
  const tipo = cita.kind === 'psicologia' ? 'Psicología' : 'Nutrición';
  const modo = cita.mode === 'online' ? 'En línea' : 'Presencial';
  const franja = cita.slot === 'manana' ? 'en la mañana' : 'en la tarde';
  const cuando = cita.status === 'aprobada' && cita.scheduled_at
    ? `${fechaLarga(cita.preferred_date)} a las ${horaAprobada(cita.scheduled_at)}`
    : `${fechaLarga(cita.preferred_date)} ${franja}`;

  return (
    <header className="rounded-2xl bg-white p-3 shadow-sm md:px-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-blue text-base font-extrabold text-white"
        >
          {cita.other_avatar_url ? <img src={cita.other_avatar_url} alt="" className="h-full w-full object-cover" /> : inicial}
        </span>
        <div className="min-w-0 flex-1">
          <p className="sr-only">{cita.my_role === 'paciente' ? 'Tu profesional' : 'Tu paciente'}</p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h1 className="display break-words text-lg text-navy-900">{cita.other_name}</h1>
            <Badge tone={estado.tone}>{estado.label}</Badge>
          </div>
          {/* Una línea: tipo · modalidad · cuándo (antes eran 4 casillas que ocupaban media pantalla). */}
          <dl className="flex flex-wrap gap-x-1.5 text-sm text-slate-600">
            <dt className="sr-only">Tipo</dt>
            <dd>{tipo}</dd>
            <dd aria-hidden="true">·</dd>
            <dt className="sr-only">Modalidad</dt>
            <dd>{modo}</dd>
            <dd aria-hidden="true">·</dd>
            <dt className="sr-only">{cita.status === 'aprobada' ? 'Fecha y hora' : 'Día preferido'}</dt>
            <dd className="first-letter:uppercase">{cuando}</dd>
          </dl>
        </div>
      </div>
    </header>
  );
}
