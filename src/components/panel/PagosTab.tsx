import { useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { repo } from '../../data';
import type { ConsultBalance, Invoice, InvoiceStatus, PatientSubscription, SubscriptionPlan } from '../../data/types';
import { useAuth } from '../../auth/AuthContext';
import { usePhase } from '../../auth/SettingsContext';
import { formatDateLong } from '../profile/labels';
import { useAsync } from '../profile/useAsync';
import Badge, { type BadgeTone } from '../ui/Badge';
import { Button } from '../ui/Button';
import { TextField } from '../ui/Field';
import Pestanas from '../ui/Pestanas';
import { EmptyState, ErrorState, Loading, errorMessage } from '../ui/States';
import PlanesYPago from '../pagos/PlanesYPago';
import PagarCard from '../pagos/PagarCard';
import VerComprobante from '../pagos/VerComprobante';
import { formatMoney } from '../pagos/formato';
import { BeneficiosPlan, SaldoConsultas } from '../pagos/planActivo';
import { Crossfade } from '../motion/Crossfade';

const STATUS: Record<InvoiceStatus, { label: string; tone: BadgeTone }> = {
  pendiente: { label: 'Pendiente', tone: 'orange' },
  reportada: { label: 'En revisión', tone: 'blue' },
  pagada: { label: 'Pagada', tone: 'green' },
  anulada: { label: 'Anulada', tone: 'slate' },
};

/** Etiquetas de tipo de factura que el paciente debe reconocer (los demás tipos se muestran sin etiqueta). */
const KIND_LABELS: Partial<Record<Invoice['kind'], string>> = {
  suscripcion_paciente: 'Suscripción del paciente',
};

const REF_MIN = 4;
const REF_MAX = 100;

type Seccion = 'plan' | 'historial';

/** Plan y pagos: «Mi plan» (lo actual) e «Historial» (todos los cobros). Con la fase 2 apagada, solo el historial. */
export default function PagosTab() {
  const { session } = useAuth();
  if (!session) return null;
  return <PagosContent userId={session.user.id} />;
}

interface Datos {
  facturas: Invoice[];
  sub: PatientSubscription | null;
  saldo: ConsultBalance | null;
  planes: SubscriptionPlan[];
}

function PagosContent({ userId }: { userId: string }) {
  const fase2 = usePhase(2);
  const [searchParams, setSearchParams] = useSearchParams();
  const state = useAsync<Datos>(async () => {
    const facturas = await repo.listMyInvoices();
    if (!fase2) return { facturas, sub: null, saldo: null, planes: [] };
    const sub = await repo.getMyPatientSubscription();
    if (sub?.status !== 'activa') return { facturas, sub, saldo: null, planes: [] };
    const [saldo, planes] = await Promise.all([repo.getMyConsultBalance(), repo.listPatientPlans()]);
    return { facturas, sub, saldo, planes };
  }, [userId, fase2]);
  // Facturas informadas en esta sesión; así la lista se actualiza sin recargar.
  const [overrides, setOverrides] = useState<Record<string, Invoice>>({});
  const [cambiando, setCambiando] = useState(false);
  // Momento de la carga: fija la comparación de vigencia sin llamar a Date.now() en cada render.
  const [ahora] = useState(() => Date.now());

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={state.reload} />;

  const { sub, saldo, planes } = state.data;
  const invoices = state.data.facturas
    .filter((inv) => inv.payer_id === userId)
    .map((inv) => overrides[inv.id] ?? inv);

  if (!fase2 && invoices.length === 0) {
    return (
      <EmptyState
        title="Pagos"
        text="No tienes cobros."
        action={{ to: '/solicitudes', label: 'Ver mis profesionales' }}
      />
    );
  }

  const onReported = (inv: Invoice) => setOverrides((prev) => ({ ...prev, [inv.id]: inv }));

  const pendiente = invoices
    .filter((inv) => inv.status === 'pendiente' && inv.kind !== 'suscripcion_paciente')
    .reduce((total, inv) => total + inv.amount, 0);
  // Cobros de consulta que piden algo (pagar o esperar revisión): van en «Mi plan».
  const porAccion = invoices.filter((inv) => inv.kind !== 'suscripcion_paciente' && (inv.status === 'pendiente' || inv.status === 'reportada'));
  const suscripcionPendiente = invoices.find((inv) => inv.kind === 'suscripcion_paciente' && inv.status === 'pendiente');
  const suscripcionEnRevision = invoices.find((inv) => inv.kind === 'suscripcion_paciente' && inv.status === 'reportada');
  const finMs = sub?.current_period_end ? Date.parse(sub.current_period_end) : Number.NaN;
  const activa = sub?.status === 'activa' && Number.isFinite(finMs) && finMs > ahora;

  const pendienteBox = pendiente > 0 ? (
    <div className="rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5">
      <p className="text-lg font-extrabold text-navy-900">{`Pendiente por pagar: ${formatMoney(pendiente)}`}</p>
      <p className="mt-1 text-sm text-slate-600">Transfiere a tu nutricionista y escribe el número de comprobante en el cobro.</p>
    </div>
  ) : null;

  if (!fase2) {
    return (
      <section className="space-y-6">
        {pendienteBox}
        <HistorialList invoices={invoices} fase2={false} onReported={onReported} />
      </section>
    );
  }

  const seccion: Seccion = searchParams.get('seccion') === 'historial' ? 'historial' : 'plan';
  const elegirSeccion = (id: Seccion) => {
    const next = new URLSearchParams(searchParams);
    if (id === 'historial') next.set('seccion', 'historial');
    else next.delete('seccion');
    setSearchParams(next);
  };

  const miPlan = (
    <div className="space-y-6">
      {suscripcionPendiente ? (
        <Crossfade key="pendiente">
          <PendienteBlock invoice={suscripcionPendiente} onSent={onReported} />
        </Crossfade>
      ) : suscripcionEnRevision ? (
        <Crossfade key="en-revision">
          <EnRevisionBlock invoice={suscripcionEnRevision} nutricionista={sub?.nutritionist_name ?? null} />
        </Crossfade>
      ) : activa && sub && !cambiando ? (
        <ActivaBlock sub={sub} saldo={saldo} features={planes.find((p) => p.id === sub.plan_id)?.features ?? []} onCambiar={() => setCambiando(true)} />
      ) : (
        <div className="space-y-4">
          {cambiando ? (
            <button
              type="button"
              onClick={() => setCambiando(false)}
              aria-label="Volver a mi plan"
              title="Volver a mi plan"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-navy-900 shadow-md shadow-navy-900/10 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : null}
          <PlanesYPago onDone={() => { setCambiando(false); state.reload(); }} />
        </div>
      )}
      {pendienteBox}
      {porAccion.length > 0 ? (
        <ul className="space-y-4">
          {porAccion.map((inv) => (
            <InvoiceRow key={inv.id} invoice={inv} onReported={onReported} />
          ))}
        </ul>
      ) : null}
    </div>
  );

  return (
    <Pestanas<Seccion>
      label="Secciones de plan y pagos"
      value={seccion}
      onChange={elegirSeccion}
      pestanas={[
        { id: 'plan', label: 'Mi plan' },
        { id: 'historial', label: 'Historial', count: invoices.length },
      ]}
    >
      {seccion === 'historial' ? <HistorialList invoices={invoices} fase2 onReported={onReported} /> : miPlan}
    </Pestanas>
  );
}

function PendienteBlock({ invoice, onSent }: { invoice: Invoice; onSent: (inv: Invoice) => void }) {
  return <PagarCard invoice={invoice} monto={formatMoney(invoice.amount)} onSent={onSent} />;
}

function EnRevisionBlock({ invoice, nutricionista }: { invoice: Invoice; nutricionista: string | null }) {
  return (
    <section aria-label="Comprobante en revisión" className="space-y-4 rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
      <div className="flex flex-wrap items-center gap-3">
        <p className="eyebrow text-brand-orange">En revisión</p>
        <Badge tone="blue">En revisión</Badge>
      </div>
      <p role="status" className="font-bold text-navy-900">
        {`Comprobante enviado · la administradora lo revisará y activará tu plan con ${nutricionista ?? 'el nutricionista que VITGO te asigne'}.`}
      </p>
      {invoice.payment_reference ? (
        <p className="text-sm text-slate-600">
          Número de comprobante: <span className="font-bold">{invoice.payment_reference}</span>
        </p>
      ) : null}
      {invoice.receipt_path ? <VerComprobante path={invoice.receipt_path} /> : null}
    </section>
  );
}

function ActivaBlock({ sub, saldo, features, onCambiar }: { sub: PatientSubscription; saldo: ConsultBalance | null; features: string[]; onCambiar: () => void }) {
  return (
    <section aria-label="Tu plan activo" className="space-y-4 rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
      <p className="eyebrow text-brand-orange">Suscripción activa</p>
      <h2 className="display text-2xl text-navy-900">{sub.plan_name}</h2>
      <p className="text-slate-700">{`Nutricionista: ${sub.nutritionist_name ?? 'por asignar'}`}</p>
      {saldo ? <SaldoConsultas saldo={saldo} /> : null}
      <BeneficiosPlan features={features} />
      <Button variant="secondary" onClick={onCambiar}>Cambiar o renovar plan</Button>
    </section>
  );
}

/** Historial: todos los cobros, una fila compacta por cobro. Sin fase 2 el formulario de comprobante va en la fila pendiente. */
function HistorialList({ invoices, fase2, onReported }: { invoices: Invoice[]; fase2: boolean; onReported: (inv: Invoice) => void }) {
  if (invoices.length === 0) return <p className="text-slate-600">No tienes cobros.</p>;
  return (
    <ul className="divide-y divide-slate-200 overflow-hidden rounded-[1.75rem] bg-white shadow-xl shadow-navy-900/5">
      {invoices.map((inv) => (
        <HistorialRow key={inv.id} invoice={inv} fase2={fase2} onReported={onReported} />
      ))}
    </ul>
  );
}

function HistorialRow({ invoice, fase2, onReported }: { invoice: Invoice; fase2: boolean; onReported: (inv: Invoice) => void }) {
  const badge = STATUS[invoice.status];
  const payee = invoice.payee_name ?? (invoice.payee_id ? 'Tu nutricionista' : 'VITGO');
  const detalle = [formatDateLong(invoice.created_at.slice(0, 10)), KIND_LABELS[invoice.kind], payee].filter(Boolean).join(' · ');
  const formulario = !fase2 && invoice.kind !== 'suscripcion_paciente' && invoice.status === 'pendiente';

  return (
    <li className="space-y-3 p-4 md:p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-bold text-navy-900">{invoice.concept}</p>
          <p className="text-sm text-slate-500">{detalle}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <p className="display text-lg text-navy-900">{formatMoney(invoice.amount)}</p>
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </div>
      </div>
      {invoice.status === 'reportada' && invoice.payment_reference ? (
        <p className="text-sm text-slate-600">
          Comprobante informado: <span className="font-bold">{invoice.payment_reference}</span>
        </p>
      ) : null}
      {formulario ? <ReportForm invoice={invoice} onReported={onReported} /> : null}
    </li>
  );
}

/** Cobro de consulta que pide acción en «Mi plan»: pagar o esperar la revisión del comprobante. */
function InvoiceRow({ invoice, onReported }: { invoice: Invoice; onReported: (inv: Invoice) => void }) {
  const badge = STATUS[invoice.status];
  const payee = invoice.payee_name ?? (invoice.payee_id ? 'Tu nutricionista' : 'VITGO');

  return (
    <li className="rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="font-extrabold text-navy-900">{invoice.concept}</p>
          <p className="mt-1 text-sm text-slate-600">{payee}</p>
          <p className="text-sm text-slate-500">{formatDateLong(invoice.created_at.slice(0, 10))}</p>
        </div>
        <div className="flex flex-col items-start gap-2 md:items-end">
          <p className="display text-xl text-navy-900">{formatMoney(invoice.amount)}</p>
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </div>
      </div>

      {invoice.status === 'reportada' && invoice.payment_reference ? (
        <p className="mt-4 text-sm text-slate-600">
          Comprobante informado: <span className="font-bold">{invoice.payment_reference}</span>
        </p>
      ) : null}

      {invoice.status === 'pendiente' ? <ReportForm invoice={invoice} onReported={onReported} /> : null}
    </li>
  );
}

/** Formulario de número de comprobante para las facturas de consulta (sin archivo). */
function ReportForm({ invoice, onReported }: { invoice: Invoice; onReported: (inv: Invoice) => void }) {
  const [reference, setReference] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = reference.trim();
    if (value.length < REF_MIN || value.length > REF_MAX) {
      setError(`El número de comprobante debe tener entre ${REF_MIN} y ${REF_MAX} caracteres.`);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await repo.reportInvoicePaid(invoice.id, value);
      onReported({ ...invoice, status: 'reportada', payment_reference: value, reported_at: new Date().toISOString() });
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="mt-5 flex flex-col gap-3 border-t border-slate-200 pt-5 md:flex-row md:items-end">
      <div className="flex-1">
        <TextField
          label="Número de comprobante"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          error={error ?? undefined}
          disabled={saving}
          autoComplete="off"
        />
      </div>
      <Button type="submit" variant="blue" disabled={saving}>
        {saving ? 'Informando…' : 'Informar pago'}
      </Button>
    </form>
  );
}
