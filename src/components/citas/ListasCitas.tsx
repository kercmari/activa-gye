import { useMemo, useState, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import Pestanas from '../ui/Pestanas';
import { LinkButton } from '../ui/Button';
import Badge, { type BadgeTone } from '../ui/Badge';
import { ErrorState, Loading } from '../ui/States';
import { repo, type AppointmentSummary, type CitaEstado, type CitaTipo } from '../../data';
import { useAsync } from '../profile/useAsync';
import AprobacionAutomatica from './AprobacionAutomatica';

export const TIPO_LABEL: Record<CitaTipo, string> = { psicologia: 'Psicología', nutricion: 'Nutrición' };
export const ESTADO_LABEL: Record<CitaEstado, string> = {
  pendiente: 'Pendiente',
  aprobada: 'Aprobada',
  rechazada: 'Rechazada',
  cancelada: 'Cancelada',
};
const ESTADO_TONE: Record<CitaEstado, BadgeTone> = { pendiente: 'orange', aprobada: 'green', rechazada: 'slate', cancelada: 'slate' };
const FRANJA_LABEL = { manana: 'Mañana', tarde: 'Tarde' } as const;
const MODO_LABEL = { online: 'En línea', presencial: 'Presencial' } as const;

const GYE_MS = 5 * 60 * 60 * 1000;
/** Día de hoy en Guayaquil (UTC-5 fijo). */
const hoyGye = (ahora: number) => new Date(ahora - GYE_MS).toISOString().slice(0, 10);

/** Fecha 'AAAA-MM-DD' en español de Ecuador, sin que el huso del navegador la mueva de día. */
export function fechaLarga(day: string): string {
  return new Intl.DateTimeFormat('es-EC', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Guayaquil' })
    .format(new Date(`${day}T12:00:00-05:00`));
}

/** Separa las citas en solicitudes (pendientes), próximas (aprobadas que no pasaron) e historial (el resto). */
export function separarCitas(citas: AppointmentSummary[], ahora: number = Date.now()) {
  const hoy = hoyGye(ahora);
  const solicitudes: AppointmentSummary[] = [];
  const proximas: AppointmentSummary[] = [];
  const historial: AppointmentSummary[] = [];
  for (const c of citas) {
    if (c.status === 'pendiente') {
      solicitudes.push(c);
      continue;
    }
    const aunNo = c.scheduled_at ? Date.parse(c.scheduled_at) >= ahora : c.preferred_date >= hoy;
    if (c.status === 'aprobada' && aunNo) proximas.push(c);
    else historial.push(c);
  }
  const porFecha = (a: AppointmentSummary, b: AppointmentSummary) =>
    (a.scheduled_at ?? a.preferred_date).localeCompare(b.scheduled_at ?? b.preferred_date);
  proximas.sort(porFecha);
  solicitudes.sort(porFecha);
  // La RPC no trae updated_at: el historial se ordena por la última actividad conocida (lo más reciente primero).
  const ultima = (c: AppointmentSummary) => c.last_message_at ?? c.scheduled_at ?? c.preferred_date ?? '';
  historial.sort((a, b) => ultima(b).localeCompare(ultima(a)));
  return { solicitudes, proximas, historial };
}

function CitaCard({ c }: { c: AppointmentSummary }) {
  const cuando = c.scheduled_at
    ? new Date(c.scheduled_at).toLocaleString('es-EC', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Guayaquil' })
    : `${fechaLarga(c.preferred_date)} · ${FRANJA_LABEL[c.slot]}`;
  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-xl shadow-navy-900/5 sm:p-5 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-extrabold text-navy-900">{c.other_name}</p>
          <Badge tone={ESTADO_TONE[c.status]}>{ESTADO_LABEL[c.status]}</Badge>
        </div>
        <p className="text-sm text-slate-500">
          {TIPO_LABEL[c.kind]} · {MODO_LABEL[c.mode]}
        </p>
        <p className="text-sm font-semibold text-slate-700">{cuando}</p>
      </div>
      <LinkButton to={`/citas/${c.id}`} variant="secondary" size="md" className="shrink-0">Abrir chat</LinkButton>
    </li>
  );
}

function Seccion({ titulo, vacio, items, id }: { titulo: string; vacio: string; items: AppointmentSummary[]; id: string }) {
  let body: ReactNode;
  if (items.length === 0) {
    body = <p className="rounded-2xl bg-white px-6 py-8 text-center text-slate-600 shadow-xl shadow-navy-900/5">{vacio}</p>;
  } else {
    body = <ul className="space-y-3">{items.map((c) => <CitaCard key={c.id} c={c} />)}</ul>;
  }
  return (
    <section aria-labelledby={id} className="space-y-4">
      <h2 id={id} className="sr-only">{titulo}</h2>
      {body}
    </section>
  );
}

type VistaCitas = 'pendientes' | 'proximas' | 'pasadas';

/** Las citas en tres pestañas: Por responder (por defecto), Próximas y Pasadas. */
export function ListasCitas({ citas }: { citas: AppointmentSummary[] }) {
  const { solicitudes, proximas, historial } = useMemo(() => separarCitas(citas), [citas]);
  const [vista, setVista] = useState<VistaCitas>('pendientes');
  return (
    <Pestanas<VistaCitas>
      label="Mis citas"
      value={vista}
      onChange={setVista}
      pestanas={[
        { id: 'pendientes', label: 'Por responder', count: solicitudes.length },
        { id: 'proximas', label: 'Próximas', count: proximas.length },
        { id: 'pasadas', label: 'Pasadas', count: historial.length },
      ]}
    >
      {vista === 'pendientes' ? <Seccion id="citas-solicitudes" titulo="Por responder" vacio="Nada por responder." items={solicitudes} /> : null}
      {vista === 'proximas' ? <Seccion id="citas-proximas" titulo="Próximas citas" vacio="No tienes citas próximas." items={proximas} /> : null}
      {vista === 'pasadas' ? <Seccion id="citas-historial" titulo="Pasadas" vacio="Aún no tienes citas pasadas." items={historial} /> : null}
    </Pestanas>
  );
}

/**
 * Panel de citas del profesional: carga las citas con cargando / error / listas, y debajo la
 * aprobación automática. Lo usan /psico y /nutri/citas.
 */
export function CitasPanel() {
  const state = useAsync<AppointmentSummary[]>(() => repo.listMyAppointments(), []);

  let citas: ReactNode;
  if (state.status === 'loading') citas = <Loading text="Cargando tus citas…" />;
  else if (state.status === 'error') citas = <ErrorState message={state.message} onRetry={state.reload} />;
  else citas = <ListasCitas citas={state.data} />;

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={state.reload}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-brand-blue hover:bg-slate-100"
          >
            <RefreshCw aria-hidden="true" className="h-4 w-4" />
            Actualizar
          </button>
        </div>
        {citas}
      </div>
      <AprobacionAutomatica />
    </div>
  );
}
