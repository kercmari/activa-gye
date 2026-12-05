/** Piezas compartidas del plan: beneficios con check y saldo de consultas (Mi panel → Pagos y Mi plan → Suscripción). */
import { CheckCircle2 } from 'lucide-react';
import type { ConsultBalance } from '../../data/types';
import { formatDateTimeLong } from '../profile/labels';
import { BarraProgreso } from '../motion/BarraProgreso';

/** Lista de beneficios del plan (`features`) con ícono check. No muestra nada si la lista está vacía. */
export function BeneficiosPlan({ features, titulo = 'Incluye:' }: { features: string[]; titulo?: string }) {
  if (features.length === 0) return null;
  return (
    <div>
      <p className="font-bold text-navy-900">{titulo}</p>
      <ul className="mt-2 space-y-2 text-sm text-slate-600">
        {features.map((texto) => (
          <li key={texto} className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" aria-hidden="true" />
            {texto}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** «Te quedan X de Y consultas · vence el …» con la barra de progreso. */
export function SaldoConsultas({ saldo }: { saldo: ConsultBalance }) {
  return (
    <>
      <p className="font-extrabold text-navy-900">
        {`Te quedan ${saldo.left} de ${saldo.quota} consultas`}
        {saldo.period_end ? ` · vence el ${formatDateTimeLong(saldo.period_end)}` : ''}
      </p>
      <BarraProgreso restantes={saldo.left} total={saldo.quota} etiqueta="Consultas disponibles" />
    </>
  );
}
