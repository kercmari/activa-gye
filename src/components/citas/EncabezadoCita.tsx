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
    <header className="rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5 md:p-6">
      <div className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-blue text-xl font-extrabold text-white"
        >
          {cita.other_avatar_url ? <img src={cita.other_avatar_url} alt="" className="h-full w-full object-cover" /> : inicial}
        </span>
        <div className="min-w-0">
          <p className="eyebrow text-brand-orange">{cita.my_role === 'paciente' ? 'Tu profesional' : 'Tu paciente'}</p>
          <h1 className="display break-words text-2xl text-navy-900 md:text-3xl">{cita.other_name}</h1>
        </div>
      </div>
      <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="font-bold text-slate-500">Tipo</dt>
          <dd className="font-semibold text-navy-900">{tipo}</dd>
        </div>
        <div>
          <dt className="font-bold text-slate-500">{cita.status === 'aprobada' ? 'Fecha y hora' : 'Día preferido'}</dt>
          <dd className="font-semibold capitalize text-navy-900">{cuando}</dd>
        </div>
        <div>
          <dt className="font-bold text-slate-500">Modalidad</dt>
          <dd className="font-semibold text-navy-900">{modo}</dd>
        </div>
        <div>
          <dt className="font-bold text-slate-500">Estado</dt>
          <dd><Badge tone={estado.tone}>{estado.label}</Badge></dd>
        </div>
      </dl>
    </header>
  );
}
