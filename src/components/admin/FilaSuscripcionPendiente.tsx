import { repo, type AdminSubscriptionRow } from '../../data';
import { contactMailto } from '../../lib/mailto';
import ConfirmDialog from '../profile/ConfirmDialog';
import { Button, buttonClasses } from '../ui/Button';
import { formatDate } from './format';
import VerComprobanteAdmin from './VerComprobanteAdmin';

export type AccionSuscripcion = { tipo: 'aprobar' | 'rechazar'; row: AdminSubscriptionRow };

const AUDIENCIA: Record<AdminSubscriptionRow['audience'], string> = {
  nutricionista: 'Nutricionista',
  paciente: 'Paciente',
};

function formatMoney(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

/** Estado del pago de una solicitud pendiente: esperando la transferencia o ya informada. */
function EstadoPago({ row }: { row: AdminSubscriptionRow }) {
  if (row.invoice_status === 'reportada') {
    return (
      <div className="mt-3">
        <span className="inline-flex rounded-full bg-blue-100 px-3 py-1 text-xs font-extrabold text-blue-800">En revisión</span>
        {row.payment_reference ? (
          <p className="mt-2 text-sm text-navy-900">Comprobante: <strong className="break-all">{row.payment_reference}</strong></p>
        ) : null}
      </div>
    );
  }
  return (
    <div className="mt-3">
      <span className="inline-flex rounded-full bg-orange-100 px-3 py-1 text-xs font-extrabold text-orange-800">Esperando pago</span>
    </div>
  );
}

/** Nutricionista que eligió el paciente, o «VITGO asigna». Solo para pacientes. */
function Elegido({ row }: { row: AdminSubscriptionRow }) {
  if (row.audience !== 'paciente') return null;
  return row.nutritionist_name ? (
    <p className="mt-2 break-words text-sm text-navy-900">
      Nutricionista elegido: <strong>{row.nutritionist_name}</strong>
    </p>
  ) : (
    <p className="mt-2 text-sm font-semibold text-navy-900">VITGO asigna</p>
  );
}

/** Comprobante que subió el paciente: botón «Ver comprobante», o «Sin archivo». */
function ComprobanteArchivo({ row }: { row: AdminSubscriptionRow }) {
  return row.receipt_path ? (
    <div className="mt-3">
      <VerComprobanteAdmin path={row.receipt_path} />
    </div>
  ) : (
    <p className="mt-3 text-sm text-slate-500">Sin archivo</p>
  );
}

/** Quién, plan, precio y fecha de una solicitud o suscripción. */
export function DatosSuscripcion({ row }: { row: AdminSubscriptionRow }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-extrabold uppercase tracking-wider text-brand-blue">{AUDIENCIA[row.audience]}</p>
      <h3 className="mt-1 truncate text-lg font-extrabold text-navy-900">{row.full_name || row.email}</h3>
      <p className="truncate text-sm text-slate-600">{row.email}</p>
      <p className="mt-2 text-sm text-navy-900">
        <strong>{row.plan_name}</strong> · {formatMoney(row.amount)} al mes
      </p>
    </div>
  );
}

interface FilaProps {
  row: AdminSubscriptionRow;
  onAccion: (accion: AccionSuscripcion) => void;
}

/** Una solicitud pendiente de suscripción: datos, pago, comprobante y acciones. Se usa en Aprobaciones y en Suscripciones. */
export default function FilaSuscripcionPendiente({ row, onAccion }: FilaProps) {
  return (
    <li className="min-w-0 rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
      <DatosSuscripcion row={row} />
      <p className="mt-2 text-xs text-slate-500">Solicitada el {formatDate(row.created_at)}</p>
      <EstadoPago row={row} />
      <Elegido row={row} />
      <ComprobanteArchivo row={row} />
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <a
          href={contactMailto(row.email, 'Tu suscripción VITGO')}
          className={buttonClasses({ variant: 'secondary' })}
        >
          Escribir
        </a>
        <Button variant="primary" onClick={() => onAccion({ tipo: 'aprobar', row })}>
          Aprobar
        </Button>
        <Button variant="danger" onClick={() => onAccion({ tipo: 'rechazar', row })}>
          Rechazar
        </Button>
      </div>
    </li>
  );
}

/** Ejecuta aprobar o rechazar una solicitud y devuelve el aviso en español para mostrar. */
export async function ejecutarAccionSuscripcion(accion: AccionSuscripcion): Promise<string> {
  const nombre = accion.row.full_name || accion.row.email;
  if (accion.tipo === 'aprobar') {
    await repo.markInvoicePaid(accion.row.invoice_id);
    return `Suscripción de ${nombre} aprobada. Quedó activa por 30 días.`;
  }
  await repo.cancelInvoice(accion.row.invoice_id);
  return `Solicitud de ${nombre} rechazada.`;
}

interface ConfirmarProps {
  accion: AccionSuscripcion;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Diálogo de confirmación antes de aprobar o rechazar una solicitud. */
export function ConfirmarAccionSuscripcion({ accion, busy, onConfirm, onCancel }: ConfirmarProps) {
  const nombre = accion.row.full_name || accion.row.email;
  return (
    <ConfirmDialog
      title={accion.tipo === 'aprobar' ? '¿Aprobar esta suscripción?' : '¿Rechazar esta solicitud?'}
      text={
        accion.tipo === 'aprobar'
          ? `Confirma que recibiste el pago de ${nombre}. La suscripción quedará activa por 30 días.`
          : `La solicitud de ${nombre} se cancelará.`
      }
      confirmLabel={accion.tipo === 'aprobar' ? 'Sí, aprobar' : 'Sí, rechazar'}
      busy={busy}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
