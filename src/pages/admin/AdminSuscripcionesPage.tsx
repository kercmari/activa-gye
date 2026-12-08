import { useState } from 'react';
import { repo, type AdminSubscriptionRow, type AdminSubscriptionsOverview } from '../../data';
import AdminShell from '../../components/admin/AdminShell';
import { formatDate } from '../../components/admin/format';
import { useLoad } from '../../components/admin/useLoad';
import FilaSuscripcionPendiente, {
  ConfirmarAccionSuscripcion,
  DatosSuscripcion,
  ejecutarAccionSuscripcion,
  type AccionSuscripcion,
} from '../../components/admin/FilaSuscripcionPendiente';
import { EmptyState, ErrorState, Loading, errorMessage } from '../../components/ui/States';
import { SelectField, TextField } from '../../components/ui/Field';

type Estado = 'todas' | 'pendientes' | 'activas';

/** Coincide por nombre, correo o plan (sin distinguir mayúsculas). */
function coincide(row: AdminSubscriptionRow, term: string): boolean {
  if (!term) return true;
  return [row.full_name, row.email, row.plan_name].some((x) => (x ?? '').toLowerCase().includes(term));
}

/** Admin → Suscripciones: solicitudes por correo (aprobar o rechazar) y suscripciones activas. */
export default function AdminSuscripcionesPage() {
  const { state, retry } = useLoad<AdminSubscriptionsOverview>(() => repo.adminSubscriptionsOverview());
  const [accion, setAccion] = useState<AccionSuscripcion | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [estado, setEstado] = useState<Estado>('todas');
  const [buscar, setBuscar] = useState('');
  const term = buscar.trim().toLowerCase();

  const confirmar = async () => {
    if (!accion) return;
    setBusy(true);
    setError(null);
    try {
      setAviso(await ejecutarAccionSuscripcion(accion));
      setAccion(null);
      retry();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const cerrar = () => {
    if (!busy) setAccion(null);
  };

  return (
    <AdminShell title="Suscripciones">
      {aviso ? <p role="status" className="mb-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{aviso}</p> : null}
      {error ? <p role="alert" className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p> : null}

      {state.status === 'loading' ? <Loading text="Cargando suscripciones…" /> : null}
      {state.status === 'error' ? <ErrorState message={state.message} onRetry={retry} /> : null}

      {state.status === 'ok' ? (
        <div className="mb-6 grid gap-4 sm:grid-cols-[minmax(0,24rem)_minmax(0,14rem)]">
          <TextField label="Buscar por nombre, correo o plan" type="search" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
          <SelectField label="Estado" value={estado} onChange={(e) => setEstado(e.target.value as Estado)}>
            <option value="todas">Todas ({state.data.pending.length + state.data.active.length})</option>
            <option value="pendientes">Pendientes ({state.data.pending.length})</option>
            <option value="activas">Activas ({state.data.active.length})</option>
          </SelectField>
        </div>
      ) : null}

      {state.status === 'ok' ? (
        <div className="flex flex-col gap-10">
          {estado !== 'activas' ? (
          <section aria-labelledby="pendientes-titulo">
            <h2 id="pendientes-titulo" className="display text-2xl text-navy-900">Solicitudes pendientes</h2>
            <p className="mt-1 text-sm text-slate-600">
              Escríbele para confirmar, y aprueba cuando confirmes el pago.
            </p>
            {state.data.pending.filter((r) => coincide(r, term)).length === 0 ? (
              <div className="mt-5">
                <EmptyState
                  title={term ? 'Ninguna solicitud coincide' : 'No hay solicitudes pendientes'}
                  text={term ? 'Prueba con otro nombre, correo o plan.' : 'Cuando alguien pida una suscripción por correo, aparecerá aquí.'}
                />
              </div>
            ) : (
              <ul className="mt-5 grid grid-cols-1 gap-4">
                {state.data.pending.filter((r) => coincide(r, term)).map((row) => (
                  <FilaSuscripcionPendiente
                    key={row.invoice_id}
                    row={row}
                    onAccion={(nueva) => { setError(null); setAccion(nueva); }}
                  />
                ))}
              </ul>
            )}
          </section>
          ) : null}

          {estado !== 'pendientes' ? (
          <section aria-labelledby="activas-titulo">
            <h2 id="activas-titulo" className="display text-2xl text-navy-900">Suscripciones activas</h2>
            {state.data.active.filter((r) => coincide(r, term)).length === 0 ? (
              <div className="mt-5">
                <EmptyState
                  title={term ? 'Ninguna suscripción coincide' : 'No hay suscripciones activas'}
                  text={term ? 'Prueba con otro nombre, correo o plan.' : 'Las suscripciones aprobadas aparecerán aquí con su vencimiento.'}
                />
              </div>
            ) : (
              <ul className="mt-5 grid grid-cols-1 gap-4">
                {state.data.active.filter((r) => coincide(r, term)).map((row) => (
                  <li key={row.subscription_id} className="min-w-0 rounded-2xl bg-white p-4 shadow-xl shadow-navy-900/5 sm:p-5">
                    <DatosSuscripcion row={row} />
                    <p className="mt-3 text-sm text-slate-700">
                      Vence el {formatDate(row.period_end)}
                      {row.recipes_left !== null ? ` · Recetas restantes: ${row.recipes_left}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
          ) : null}
        </div>
      ) : null}

      {accion ? (
        <ConfirmarAccionSuscripcion accion={accion} busy={busy} onConfirm={() => void confirmar()} onCancel={cerrar} />
      ) : null}
    </AdminShell>
  );
}
