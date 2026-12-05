import { repo, type AppointmentSummary, type CitaEstado, type CitaFranja } from '../../data';
import { usePhase } from '../../auth/SettingsContext';
import { useAsync } from '../profile/useAsync';
import { LinkButton } from '../ui/Button';
import { ErrorState, Loading } from '../ui/States';

const FRANJA: Record<CitaFranja, string> = { manana: 'Mañana', tarde: 'Tarde' };
const TIPO: Record<AppointmentSummary['kind'], string> = { psicologia: 'Psicología', nutricion: 'Nutrición' };

/** «lun 7 dic, 10:30» en hora de Guayaquil. */
function fechaHora(iso: string): string {
  return new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

/** Día preferido 'AAAA-MM-DD' (al mediodía para que la zona horaria no lo mueva de día). */
function diaPreferido(iso: string): string {
  return new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'medium' }).format(new Date(`${iso}T12:00:00-05:00`));
}

function textoEstado(estado: CitaEstado, scheduledAt: string | null): string {
  if (estado === 'pendiente') return 'Pendiente';
  if (estado === 'aprobada') return scheduledAt ? `Aprobada · ${fechaHora(scheduledAt)}` : 'Aprobada';
  if (estado === 'rechazada') return 'Rechazada';
  return 'Cancelada';
}

/** Mis citas: con el nutricionista (fase 2) y con el psicólogo (fase 3). */
export default function MisCitas() {
  const fase2 = usePhase(2);
  const fase3 = usePhase(3);
  // Promesa desde el primer momento: un fallo síncrono también llega como error con «Reintentar».
  const citas = useAsync(() => Promise.resolve().then(() => repo.listMyAppointments()), []);

  if (citas.status === 'loading') return <Loading text="Cargando tus citas…" />;
  if (citas.status === 'error') return <ErrorState message={citas.message} onRetry={citas.reload} />;

  const visibles = citas.data.filter((c) => (c.kind === 'nutricion' ? fase2 : fase3));
  if (visibles.length === 0) {
    return <p className="rounded-[1.75rem] bg-white p-6 text-center font-semibold text-slate-600 shadow-xl shadow-navy-900/5">Aún no tienes citas.</p>;
  }

  return (
    <ul className="space-y-4">
      {visibles.map((cita) => (
        <li key={cita.id} className="flex flex-wrap items-center justify-between gap-4 rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5">
          <div className="min-w-0">
            <p className="font-extrabold text-navy-900">{cita.other_name}</p>
            <p className="text-sm text-slate-500">
              {TIPO[cita.kind]} · {cita.status === 'aprobada' && cita.scheduled_at ? '' : `Día preferido: ${diaPreferido(cita.preferred_date)}, ${FRANJA[cita.slot].toLowerCase()} · `}
              {textoEstado(cita.status, cita.scheduled_at)}
            </p>
            {cita.unread > 0 ? (
              <p className="mt-1 text-sm font-bold text-brand-orange">{cita.unread === 1 ? '1 mensaje nuevo' : `${cita.unread} mensajes nuevos`}</p>
            ) : null}
          </div>
          <LinkButton to={`/citas/${cita.id}`} variant="secondary">Abrir chat</LinkButton>
        </li>
      ))}
    </ul>
  );
}
