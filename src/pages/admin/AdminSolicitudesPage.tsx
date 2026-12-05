import { repo, type AdminCareRequestRow } from '../../data';
import PhaseGate from '../../components/PhaseGate';
import AdminShell from '../../components/admin/AdminShell';
import { formatDate } from '../../components/admin/format';
import { useLoad } from '../../components/admin/useLoad';
import { LinkButton } from '../../components/ui/Button';
import { EmptyState, ErrorState, Loading } from '../../components/ui/States';

const ESTADO: Record<AdminCareRequestRow['status'], string> = {
  abierta: 'Abierta',
  aceptada: 'Aceptada',
};

/** Solicitudes de nutricionista dirigidas (admin_list_care_requests). La administración responde en el chat, no acepta. */
function Contenido() {
  const { state, retry } = useLoad<AdminCareRequestRow[]>(() => repo.adminListCareRequests());

  if (state.status === 'loading') return <Loading text="Cargando solicitudes…" />;
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={retry} />;

  const filas = state.data;
  if (filas.length === 0) {
    return (
      <EmptyState
        title="Solicitudes de nutricionista"
        text="No hay solicitudes de nutricionista por ahora."
        action={{ label: 'Reintentar', onClick: retry }}
      />
    );
  }

  const abiertas = filas.filter((f) => f.status === 'abierta').length;
  return (
    <div className="space-y-5">
      <p className="text-sm font-semibold text-slate-600">Abiertas: {abiertas}</p>
      <ul className="flex flex-col gap-3">
        {filas.map((f) => (
          <li key={f.id} className="flex min-w-0 flex-col gap-4 rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <p className="truncate font-extrabold text-navy-900">{f.patient_name || 'Paciente'}</p>
              <p className="truncate text-sm text-slate-600">Nutricionista: {f.nutritionist_name || '—'}</p>
              <p className="text-sm font-semibold text-navy-900">Estado: {ESTADO[f.status] ?? f.status}</p>
              {f.last_message ? <p className="line-clamp-2 break-words text-sm text-slate-700">“{f.last_message}”</p> : null}
              <p className="text-xs text-slate-500">Fecha: {formatDate(f.last_at)}</p>
            </div>
            <LinkButton to={`/solicitudes/${f.id}`} variant="primary" size="md" className="shrink-0">Abrir chat</LinkButton>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Admin → Solicitudes de nutricionista. Con la fase 2 apagada, la URL muestra la salida de PhaseGate. */
export default function AdminSolicitudesPage() {
  return (
    <PhaseGate phase={2} title="Solicitudes de nutricionista" back={{ to: '/admin', label: 'Volver al resumen' }}>
      <AdminShell title="Solicitudes de nutricionista">
        <Contenido />
      </AdminShell>
    </PhaseGate>
  );
}
