import { useState } from 'react';
import { repo, type AdminSubscriptionsOverview, type PendingNutritionist } from '../../data';
import AdminShell from '../../components/admin/AdminShell';
import { formatDate } from '../../components/admin/format';
import { useLoad } from '../../components/admin/useLoad';
import FilaSuscripcionPendiente, {
  ConfirmarAccionSuscripcion,
  ejecutarAccionSuscripcion,
  type AccionSuscripcion,
} from '../../components/admin/FilaSuscripcionPendiente';
import ConfirmDialog from '../../components/profile/ConfirmDialog';
import { Button } from '../../components/ui/Button';
import { ErrorState, Loading, errorMessage } from '../../components/ui/States';

interface RevisionNutri {
  nutri: PendingNutritionist;
  approve: boolean;
}

/** Rol pedido en la solicitud; las solicitudes viejas (sin rol) son de nutricionista. */
function rolPedido(nutri: PendingNutritionist): 'Nutricionista' | 'Psicólogo' {
  return nutri.requested_role === 'psicologo' ? 'Psicólogo' : 'Nutricionista';
}

/** Admin → Aprobaciones: suscripciones por aprobar y nutricionistas por aprobar, en un solo lugar. */
export default function AdminAprobacionesPage() {
  const suscripciones = useLoad<AdminSubscriptionsOverview>(() => repo.adminSubscriptionsOverview());
  const nutris = useLoad<PendingNutritionist[]>(() => repo.adminPendingNutritionists());

  const [accion, setAccion] = useState<AccionSuscripcion | null>(null);
  const [revision, setRevision] = useState<RevisionNutri | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const confirmarSuscripcion = async () => {
    if (!accion) return;
    setBusy(true);
    setError(null);
    try {
      setAviso(await ejecutarAccionSuscripcion(accion));
      setAccion(null);
      suscripciones.retry();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const confirmarNutri = async () => {
    if (!revision) return;
    const { nutri, approve } = revision;
    setBusy(true);
    setError(null);
    try {
      await repo.adminReviewNutri(nutri.id, approve);
      setAviso(approve
        ? `${nutri.email} ya es ${rolPedido(nutri).toLowerCase()}.`
        : `Solicitud de ${nutri.email} rechazada. Sigue como paciente.`);
      setRevision(null);
      nutris.retry();
    } catch (e) {
      setError(errorMessage(e));
      setRevision(null);
    } finally {
      setBusy(false);
    }
  };

  const cerrar = () => {
    if (busy) return;
    setAccion(null);
    setRevision(null);
  };

  return (
    <AdminShell title="Aprobaciones">
      {aviso ? <p role="status" className="mb-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{aviso}</p> : null}
      {error ? <p role="alert" className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p> : null}

      <div className="flex flex-col gap-10">
        <section aria-labelledby="suscripciones-por-aprobar" className="min-w-0">
          <h2 id="suscripciones-por-aprobar" className="display text-2xl text-navy-900">Suscripciones por aprobar</h2>
          {suscripciones.state.status === 'loading' ? <div className="mt-5"><Loading text="Cargando suscripciones…" /></div> : null}
          {suscripciones.state.status === 'error' ? (
            <div className="mt-5"><ErrorState message={suscripciones.state.message} onRetry={suscripciones.retry} /></div>
          ) : null}
          {suscripciones.state.status === 'ok' && suscripciones.state.data.pending.length === 0 ? (
            <p className="mt-5 rounded-2xl bg-white px-5 py-4 text-sm font-semibold text-slate-600 shadow-sm">No hay nada por aprobar</p>
          ) : null}
          {suscripciones.state.status === 'ok' && suscripciones.state.data.pending.length > 0 ? (
            <ul className="mt-5 grid grid-cols-1 gap-4">
              {suscripciones.state.data.pending.map((row) => (
                <FilaSuscripcionPendiente
                  key={row.invoice_id}
                  row={row}
                  onAccion={(nueva) => { setError(null); setAccion(nueva); }}
                />
              ))}
            </ul>
          ) : null}
        </section>

        <section aria-labelledby="profesionales-por-aprobar" className="min-w-0">
          <h2 id="profesionales-por-aprobar" className="display text-2xl text-navy-900">Profesionales por aprobar</h2>
          <p className="mt-2 text-sm text-slate-600">
            Quien pidió ser profesional no ve fichas de pacientes hasta que la apruebes.
          </p>
          {nutris.state.status === 'loading' ? <div className="mt-5"><Loading text="Cargando nutricionistas…" /></div> : null}
          {nutris.state.status === 'error' ? (
            <div className="mt-5"><ErrorState message={nutris.state.message} onRetry={nutris.retry} /></div>
          ) : null}
          {nutris.state.status === 'ok' && nutris.state.data.length === 0 ? (
            <p className="mt-5 rounded-2xl bg-white px-5 py-4 text-sm font-semibold text-slate-600 shadow-sm">No hay nada por aprobar</p>
          ) : null}
          {nutris.state.status === 'ok' && nutris.state.data.length > 0 ? (
            <ul className="mt-5 flex flex-col gap-3">
              {nutris.state.data.map((nutri) => (
                <li key={nutri.id} className="flex min-w-0 flex-col gap-4 rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-extrabold text-navy-900">{nutri.full_name || '—'}</p>
                    <p className="truncate text-sm text-slate-600">{nutri.email}</p>
                    <p className="mt-1 text-sm font-semibold text-navy-900">{rolPedido(nutri)}{nutri.specialty ? ` · ${nutri.specialty}` : ''}</p>
                    <p className="mt-1 text-xs text-slate-500">Pidió el {formatDate(nutri.created_at)}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-3">
                    <Button variant="primary" size="md" disabled={busy} onClick={() => { setError(null); setRevision({ nutri, approve: true }); }}>
                      Aprobar
                    </Button>
                    <Button variant="secondary" size="md" disabled={busy} onClick={() => { setError(null); setRevision({ nutri, approve: false }); }}>
                      Rechazar
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      </div>

      {accion ? (
        <ConfirmarAccionSuscripcion accion={accion} busy={busy} onConfirm={() => void confirmarSuscripcion()} onCancel={cerrar} />
      ) : null}

      {revision ? (
        <ConfirmDialog
          title={revision.approve ? `¿Aprobar como ${rolPedido(revision.nutri).toLowerCase()}?` : '¿Rechazar esta solicitud?'}
          text={
            revision.approve
              ? `${revision.nutri.email} podrá ver las fichas de pacientes como ${rolPedido(revision.nutri).toLowerCase()}.`
              : `${revision.nutri.email} seguirá como paciente.`
          }
          confirmLabel={revision.approve ? 'Sí, aprobar' : 'Sí, rechazar'}
          busy={busy}
          onConfirm={() => void confirmarNutri()}
          onCancel={cerrar}
        />
      ) : null}
    </AdminShell>
  );
}
