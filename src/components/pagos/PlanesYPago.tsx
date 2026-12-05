/** Flujo de suscripción del paciente en tres pasos: elegir plan, elegir nutricionista y pagar con comprobante. */
import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { repo } from '../../data';
import { usePhase } from '../../auth/SettingsContext';
import type { Invoice, SubscriptionPlan } from '../../data/types';
import { useAsync } from '../profile/useAsync';
import { Button, LinkButton } from '../ui/Button';
import { ErrorState, Loading, errorMessage } from '../ui/States';
import DatosTransferencia from '../plan/DatosTransferencia';
import ElegirNutricionista from './ElegirNutricionista';
import ComprobanteForm from './ComprobanteForm';
import { formatPrecio } from './formato';

type Paso = 1 | 2 | 3;

const PASOS: { n: Paso; label: string }[] = [
  { n: 1, label: 'Elige tu plan' },
  { n: 2, label: 'Elige tu nutricionista' },
  { n: 3, label: 'Paga y envía tu comprobante' },
];

/** Paso 1 «Elige tu plan», paso 2 «Elige tu nutricionista» y paso 3 «Paga y envía tu comprobante». */
export default function PlanesYPago({ onDone }: { onDone?: () => void }) {
  const planes = useAsync(() => repo.listPatientPlans(), []);
  const [paso, setPaso] = useState<Paso>(1);
  const [planId, setPlanId] = useState<string | null>(null);
  const [nutriId, setNutriId] = useState<string | null>(null);
  const [nutriNombre, setNutriNombre] = useState<string | null>(null);
  const [factura, setFactura] = useState<Invoice | null>(null);
  const [enviado, setEnviado] = useState(false);
  const [continuando, setContinuando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const continuar = async () => {
    if (!planId) return;
    setContinuando(true);
    setError(null);
    try {
      // Nombre para el mensaje final; si la búsqueda falla, el mensaje dice «tu nutricionista elegida».
      const nombre = nutriId
        ? (await repo.listAvailableNutritionists().catch(() => [])).find((n) => n.id === nutriId)?.full_name ?? null
        : null;
      const inv = await repo.choosePatientPlan(planId, nutriId);
      setNutriNombre(nombre);
      setFactura(inv);
      setPaso(3);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setContinuando(false);
    }
  };

  // El plan de mayor precio lleva la etiqueta «Recomendado».
  const planRecomendado = planes.status === 'ok'
    ? planes.data.reduce<SubscriptionPlan | null>((mayor, p) => (!mayor || p.monthly_price > mayor.monthly_price ? p : mayor), null)
    : null;

  const nombreEnMensaje = nutriId ? (nutriNombre ?? 'tu nutricionista elegida') : 'el nutricionista que VITGO te asigne';

  return (
    <section aria-label="Planes y pago" className="space-y-6">
      <ol aria-label="Pasos para suscribirte" className="flex flex-wrap gap-2">
        {PASOS.map((p) => (
          <li
            key={p.n}
            aria-current={paso === p.n ? 'step' : undefined}
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${paso === p.n ? 'bg-brand-blue text-white' : paso > p.n ? 'bg-brand-blue/10 text-navy-900' : 'bg-slate-100 text-slate-500'}`}
          >
            <span aria-hidden="true">{p.n}</span>
            <span>{p.label}</span>
          </li>
        ))}
      </ol>

      {paso === 1 ? (
        planes.status === 'loading' ? (
          <Loading text="Cargando planes…" />
        ) : planes.status === 'error' ? (
          <ErrorState message={planes.message} onRetry={planes.reload} />
        ) : (
          <div className="space-y-4">
            <h2 className="display text-2xl text-navy-900">Elige tu plan</h2>
            <ul className="grid gap-6 md:grid-cols-3">
              <li className="flex flex-col rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
                <p className="font-extrabold text-navy-900">Gratis</p>
                <p className="display mt-2 text-3xl text-navy-900">$0</p>
                <p className="mt-2 text-sm text-slate-600">Tu semana gratis, sin nutricionista.</p>
                <div className="mt-auto pt-6">
                  <LinkButton to="/mi-plan/hoy" variant="secondary" className="w-full">Ir a mi semana</LinkButton>
                </div>
              </li>
              {planes.data.map((plan) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  recomendado={plan.id === planRecomendado?.id}
                  onElegir={() => {
                    setPlanId(plan.id);
                    setError(null);
                    setPaso(2);
                  }}
                />
              ))}
            </ul>
          </div>
        )
      ) : null}

      {paso === 2 ? (
        <div className="space-y-6 rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
          <h2 className="display text-2xl text-navy-900">Elige tu nutricionista</h2>
          <ElegirNutricionista value={nutriId} onChange={setNutriId} />
          {error ? (
            <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{error}</p>
          ) : null}
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <Button variant="primary" onClick={() => void continuar()} disabled={continuando || !planId} className="w-full md:w-auto">
              {continuando ? 'Registrando…' : 'Continuar al pago'}
            </Button>
            <Button variant="ghost" onClick={() => { setError(null); setPaso(1); }} disabled={continuando}>
              Volver a los planes
            </Button>
          </div>
        </div>
      ) : null}

      {paso === 3 && factura ? (
        <div className="space-y-6">
          <h2 className="display text-2xl text-navy-900">Paga y envía tu comprobante</h2>
          <DatosTransferencia monto={formatPrecio(factura.amount)} />
          <div className="rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
            {enviado ? (
              <p role="status" className="rounded-2xl bg-slate-100 px-4 py-3 text-sm font-bold text-navy-900">
                {`Comprobante enviado · la administradora lo revisará y activará tu plan con ${nombreEnMensaje}.`}
              </p>
            ) : (
              <ComprobanteForm
                invoice={factura}
                onSent={(inv) => {
                  setFactura(inv);
                  setEnviado(true);
                  onDone?.();
                }}
              />
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function PlanCard({ plan, recomendado, onElegir }: { plan: SubscriptionPlan; recomendado: boolean; onElegir: () => void }) {
  const recetas = plan.recipe_quota ?? 0;
  const psicologia = usePhase(3);
  return (
    <li
      className={`relative flex flex-col rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5 ${recomendado ? 'ring-2 ring-brand-orange' : ''}`}
    >
      {recomendado ? (
        <span className="absolute -top-3 left-6 rounded-full bg-brand-orange px-3 py-1 text-xs font-extrabold text-white shadow-lg shadow-brand-orange/30">
          Recomendado
        </span>
      ) : null}
      <p className="font-extrabold text-navy-900">{plan.name}</p>
      <p className="display mt-2 text-3xl text-navy-900">{`${formatPrecio(plan.monthly_price)} al mes`}</p>
      <p className="mt-2 font-semibold text-slate-700">{`${recetas} recetas de tu nutricionista`}</p>
      {psicologia ? <p className="mt-2 text-sm font-semibold text-slate-700">Psicólogos: elige y agenda citas</p> : null}
      {plan.features.length > 0 ? (
        <ul className="mt-5 space-y-2 text-sm text-slate-600">
          {plan.features.map((texto) => (
            <li key={texto} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" aria-hidden="true" />
              {texto}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-auto pt-6">
        <Button variant="primary" onClick={onElegir} aria-label={`Suscribirme al ${plan.name}`} className="w-full">Suscribirme</Button>
      </div>
    </li>
  );
}
