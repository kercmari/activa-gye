/** Suscripción del paciente: elegir plan y, en una sola tarjeta, pagar y enviar el comprobante. */
import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { repo } from '../../data';
import { usePhase } from '../../auth/SettingsContext';
import type { Invoice, SubscriptionPlan } from '../../data/types';
import { useAsync } from '../profile/useAsync';
import { Link } from 'react-router';
import { Button } from '../ui/Button';
import { ErrorState, Loading, errorMessage } from '../ui/States';
import PagarCard from './PagarCard';
import { formatPrecio } from './formato';

type Paso = 1 | 2;

/** Paso 1 «Elige tu plan» y paso 2 «Paga y envía tu comprobante». El nutricionista se pide después, con el plan activo. */
export default function PlanesYPago({ onDone }: { onDone?: () => void }) {
  const planes = useAsync(() => repo.listPatientPlans(), []);
  const [paso, setPaso] = useState<Paso>(1);
  const [factura, setFactura] = useState<Invoice | null>(null);
  const [enviado, setEnviado] = useState(false);
  const [continuando, setContinuando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const elegir = async (planId: string) => {
    setContinuando(true);
    setError(null);
    try {
      const inv = await repo.choosePatientPlan(planId, null);
      setFactura(inv);
      setPaso(2);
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

  return (
    <section aria-label="Planes y pago" className="space-y-6">
      {paso === 1 ? (
        planes.status === 'loading' ? (
          <Loading text="Cargando planes…" />
        ) : planes.status === 'error' ? (
          <ErrorState message={planes.message} onRetry={planes.reload} />
        ) : (
          <div className="space-y-4">
            <h2 className="display text-2xl text-navy-900">Elige tu plan</h2>
            {error ? (
              <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{error}</p>
            ) : null}
            <ul className="grid grid-cols-2 gap-3 md:gap-4">
              {planes.data.map((plan) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  recomendado={plan.id === planRecomendado?.id}
                  disabled={continuando}
                  onElegir={() => void elegir(plan.id)}
                />
              ))}
            </ul>
            <p className="text-sm text-slate-600">
              ¿Prefieres seguir gratis?{' '}
              <Link to="/mi-plan/hoy" className="font-bold text-brand-blue underline">Ir a mi semana</Link>
            </p>
          </div>
        )
      ) : null}

      {paso === 2 && factura ? (
        enviado ? (
          <p role="status" className="rounded-[1.75rem] bg-white p-5 text-sm font-bold text-navy-900 shadow-xl shadow-navy-900/5">
            Comprobante enviado. Te avisamos cuando tu plan esté activo.
          </p>
        ) : (
          <PagarCard
            invoice={factura}
            monto={formatPrecio(factura.amount)}
            onSent={(inv) => {
              setFactura(inv);
              setEnviado(true);
              onDone?.();
            }}
          />
        )
      ) : null}
    </section>
  );
}

function PlanCard({ plan, recomendado, disabled, onElegir }: { plan: SubscriptionPlan; recomendado: boolean; disabled: boolean; onElegir: () => void }) {
  const psicologia = usePhase(3);
  // La línea de consultas ya va arriba: no se repite en la lista.
  const extras = plan.features.filter((texto) => !/consultas al mes/i.test(texto));
  return (
    <li
      className={`relative flex flex-col rounded-[1.75rem] bg-white p-4 shadow-xl md:p-5 shadow-navy-900/5 ${recomendado ? 'ring-2 ring-brand-orange' : ''}`}
    >
      {recomendado ? (
        <span className="absolute -top-3 left-6 rounded-full bg-brand-orange px-3 py-1 text-xs font-extrabold text-white shadow-lg shadow-brand-orange/30">
          Recomendado
        </span>
      ) : null}
      <p className="font-extrabold text-navy-900">{plan.name}</p>
      <p className="display mt-1 text-xl text-navy-900 md:text-2xl">{formatPrecio(plan.monthly_price)}<span className="text-sm text-slate-500"> /mes</span></p>
      {plan.consult_quota !== null && plan.consult_quota !== undefined ? (
        <p className="mt-1 text-sm font-semibold text-slate-700">{`${plan.consult_quota} consultas al mes`}</p>
      ) : null}
      {psicologia ? <p className="mt-1 text-xs font-semibold text-slate-600">Incluye psicólogos</p> : null}
      {extras.length > 0 ? (
        <ul className="mt-3 hidden space-y-1 text-sm text-slate-600 sm:block">
          {extras.map((texto) => (
            <li key={texto} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" aria-hidden="true" />
              {texto}
            </li>
          ))}
        </ul>
      ) : null}
      {extras.length > 0 ? (
        <details className="mt-2 text-xs text-slate-600 sm:hidden">
          <summary className="cursor-pointer font-bold text-brand-blue">Qué incluye</summary>
          <ul className="mt-1 space-y-1">
            {extras.map((texto) => <li key={texto}>{texto}</li>)}
          </ul>
        </details>
      ) : null}
      <div className="mt-auto pt-3">
        <Button variant="primary" onClick={onElegir} disabled={disabled} aria-label={`Suscribirme al ${plan.name}`} className="w-full">
          {disabled ? 'Registrando…' : 'Suscribirme'}
        </Button>
      </div>
    </li>
  );
}
