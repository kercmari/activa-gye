import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { RefreshCw } from 'lucide-react';
import { repo, type AdminCareRequestRow, type CareRequest } from '../../data';
import { useAuth } from '../../auth/AuthContext';
import PhaseGate from '../../components/PhaseGate';
import NutriShell from '../../components/nutri/NutriShell';
import { codeOf, hace } from '../../components/nutri/format';
import { GOAL_LABELS, SEX_LABELS } from '../../components/nutrition/labels';
import { useAsync, type AsyncState } from '../../components/profile/useAsync';
import Pestanas from '../../components/ui/Pestanas';
import { Button, LinkButton } from '../../components/ui/Button';
import { ErrorState, Loading, errorMessage } from '../../components/ui/States';

interface Notice {
  message: string;
  /** Botón útil junto al aviso (p. ej. ver la suscripción). */
  action?: { label: string; to: string };
}

/** Códigos que se resuelven llevando al nutricionista a su suscripción. */
type Vista = 'nuevas' | 'bolsa' | 'conversaciones';

const SUBSCRIPTION_CODES = new Set(['SIN_SUSCRIPCION', 'CUPO_PLAN_LLENO']);

/** Solicitud dirigida a esta nutricionista: el mensaje del paciente y el chat (la respuesta se hace ahí). */
function DirigidaCard({ r }: { r: CareRequest }) {
  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-xl shadow-navy-900/5 sm:p-5 md:flex-row md:items-start md:justify-between">
      <div className="min-w-0 space-y-1">
        <p className="font-extrabold text-navy-900">{r.patient_name ?? 'Paciente'}</p>
        {r.message ? <p className="line-clamp-3 break-words pt-1 text-slate-700">“{r.message}”</p> : null}
        <p className="text-xs font-semibold text-slate-400">{hace(r.created_at)}</p>
      </div>
      <LinkButton to={`/solicitudes/${r.id}`} variant="primary" className="shrink-0">Abrir chat</LinkButton>
    </li>
  );
}

/** Conversaciones con mis pacientes aceptados: aquí llegan también los mensajes «Para el …» de la Agenda. */
function Conversaciones({ lista }: { lista: AsyncState<AdminCareRequestRow[]> & { reload: () => void } }) {
  return (
    <section aria-labelledby="conversaciones-pacientes" className="space-y-4">
      <h2 id="conversaciones-pacientes" className="sr-only">Conversaciones con tus pacientes</h2>
      {lista.status === 'loading' ? <Loading text="Cargando conversaciones…" /> : null}
      {lista.status === 'error' ? <ErrorState message={lista.message} onRetry={lista.reload} /> : null}
      {lista.status === 'ok' && lista.data.length === 0 ? (
        <p className="rounded-2xl bg-white p-5 text-slate-600 shadow-xl shadow-navy-900/5">Aún no tienes conversaciones.</p>
      ) : null}
      {lista.status === 'ok' && lista.data.length > 0 ? (
        <ul className="space-y-3">
          {lista.data.map((f) => (
            <li key={f.id} className="flex min-w-0 flex-col gap-3 rounded-2xl bg-white p-4 shadow-xl shadow-navy-900/5 sm:p-5 md:flex-row md:items-start md:justify-between">
              <div className="min-w-0 space-y-1">
                <p className="font-extrabold text-navy-900">{f.patient_name || 'Paciente'}</p>
                {f.last_message ? <p className="line-clamp-2 break-words pt-1 text-slate-700">“{f.last_message}”</p> : null}
                <p className="text-xs font-semibold text-slate-400">{hace(f.last_at)}</p>
              </div>
              <LinkButton to={`/solicitudes/${f.id}`} variant="primary" className="shrink-0">Abrir chat</LinkButton>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function RequestCard({
  r,
  busy,
  onAccept,
}: {
  r: CareRequest;
  busy: boolean;
  onAccept: (r: CareRequest) => void;
}) {
  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-xl shadow-navy-900/5 sm:p-5 md:flex-row md:items-start md:justify-between">
      <div className="min-w-0 space-y-1">
        <p className="font-extrabold text-navy-900">{r.patient_name ?? 'Paciente'}</p>
        <p className="text-sm text-slate-500">
          {r.patient_age != null ? `${r.patient_age} años` : 'Edad sin dato'}
          {r.patient_sex ? ` · ${SEX_LABELS[r.patient_sex]}` : ''}
          {r.patient_goal ? ` · Objetivo: ${GOAL_LABELS[r.patient_goal]}` : ''}
        </p>
        {r.message ? <p className="line-clamp-3 break-words pt-1 text-slate-700">“{r.message}”</p> : null}
        <p className="text-xs font-semibold text-slate-400">{hace(r.created_at)}</p>
      </div>
      <Button variant="primary" onClick={() => onAccept(r)} disabled={busy} className="shrink-0">
        {busy ? 'Aceptando…' : 'Aceptar'}
      </Button>
    </li>
  );
}

/** Una línea que explica solo la pestaña abierta. */
const AYUDA: Record<Vista, string> = {
  nuevas: 'Pacientes que te eligieron a ti.',
  bolsa: 'Pacientes que buscan nutricionista. Quien acepta primero, lo atiende.',
  conversaciones: 'Tus pacientes aceptados.',
};

function SolicitudesContent() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const yo = session?.profile.id ?? null;
  const state = useAsync<CareRequest[]>(() => repo.listOpenCareRequests(), []);
  const [gone, setGone] = useState<Set<string>>(() => new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const conversaciones = useAsync<AdminCareRequestRow[]>(() => repo.listMyCareConversations(), []);
  const [elegida, setElegida] = useState<Vista | null>(null);

  const reload = () => {
    setNotice(null);
    state.reload();
    conversaciones.reload();
  };

  const accept = async (r: CareRequest) => {
    setBusyId(r.id);
    setNotice(null);
    try {
      await repo.acceptCareRequest(r.id);
      navigate(`/nutri/pacientes/${r.patient_id}`);
    } catch (e) {
      const code = codeOf(e);
      if (code === 'YA_TOMADA') {
        setGone((prev) => new Set(prev).add(r.id));
        setNotice({ message: 'Otro nutricionista ya la aceptó.' });
      } else if (code && SUBSCRIPTION_CODES.has(code)) {
        setNotice({ message: errorMessage(e), action: { label: 'Ver mi suscripción', to: '/nutri/suscripcion' } });
      } else {
        setNotice({ message: errorMessage(e) });
      }
    } finally {
      setBusyId(null);
    }
  };

  let body: ReactNode;
  if (state.status === 'loading') {
    body = <Loading />;
  } else if (state.status === 'error') {
    body = <ErrorState message={state.message} onRetry={reload} />;
  } else {
    // La lista trae las dirigidas a esta nutricionista y la bolsa sin dirigir: se separan en pestañas.
    const dirigidas = state.data.filter((r) => r.nutritionist_id !== null && r.nutritionist_id === yo);
    const bolsa = state.data.filter((r) => r.nutritionist_id === null && !gone.has(r.id));
    // Por defecto se abre «Para ti» si hay alguna; si no, «Sin asignar».
    const vista: Vista = elegida ?? (dirigidas.length > 0 ? 'nuevas' : 'bolsa');
    body = (
      <Pestanas<Vista>
        label="Tipos de solicitudes"
        value={vista}
        onChange={setElegida}
        extra={
          <button
            type="button"
            onClick={reload}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-navy-900 hover:bg-white"
          >
            <RefreshCw aria-hidden="true" className="h-4 w-4" />
            Actualizar
          </button>
        }
        ayuda={AYUDA[vista]}
        pestanas={[
          { id: 'nuevas', label: 'Para ti', count: dirigidas.length },
          { id: 'bolsa', label: 'Sin asignar', count: bolsa.length },
          { id: 'conversaciones', label: 'Conversaciones', count: conversaciones.status === 'ok' ? conversaciones.data.length : undefined },
        ]}
      >
        {vista === 'nuevas' ? (
          <section aria-labelledby="solicitudes-para-ti" className="space-y-4">
            <h2 id="solicitudes-para-ti" className="sr-only">Solicitudes para ti</h2>
            {dirigidas.length === 0 ? (
              <p className="rounded-2xl bg-white p-5 text-slate-600 shadow-xl shadow-navy-900/5">Nadie te ha escrito todavía.</p>
            ) : (
              <ul className="space-y-3">
                {dirigidas.map((r) => (
                  <DirigidaCard key={r.id} r={r} />
                ))}
              </ul>
            )}
          </section>
        ) : null}
        {vista === 'bolsa' ? (
          <section aria-label="Solicitudes sin asignar" className="space-y-4">
            {bolsa.length === 0 ? (
              <p className="rounded-2xl bg-white p-5 text-slate-600 shadow-xl shadow-navy-900/5">No hay pacientes esperando.</p>
            ) : (
              <ul className="space-y-3">
                {bolsa.map((r) => (
                  <RequestCard key={r.id} r={r} busy={busyId === r.id} onAccept={accept} />
                ))}
              </ul>
            )}
          </section>
        ) : null}
        {vista === 'conversaciones' ? <Conversaciones lista={conversaciones} /> : null}
      </Pestanas>
    );
  }

  return (
    <div className="space-y-6">
      {notice ? (
        <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-orange-200 bg-orange-50 px-5 py-4 md:flex-row md:items-center md:justify-between">
          <p className="font-bold text-brand-orange-dark">{notice.message}</p>
          {notice.action ? <LinkButton to={notice.action.to} variant="primary" size="md">{notice.action.label}</LinkButton> : null}
        </div>
      ) : null}

      {body}
    </div>
  );
}

export default function Page() {
  return (
    <PhaseGate phase={2} title="Panel del nutricionista" back={{ to: '/', label: 'Ir al inicio' }}>
      <NutriShell title="Solicitudes">
        <SolicitudesContent />
      </NutriShell>
    </PhaseGate>
  );
}
