import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

/** Datos para pagar por transferencia o depósito (cuenta de demostración), compactos, con botón para copiar. Va dentro de la tarjeta de pago. */

/** Cuenta de demostración: no es una cuenta real. La administradora confirma cada pago a mano. */
export const CUENTA_DEMO = {
  banco: 'Banco Guayaquil',
  tipo: 'Cuenta de ahorros',
  numero: '0012345678',
  titular: 'VITGO Nutrición S.A.',
  ruc: '0999999999001',
} as const;

const FILAS: { label: string; value: string; copiar?: boolean }[] = [
  { label: 'Banco', value: CUENTA_DEMO.banco },
  { label: 'Tipo', value: 'Ahorros' },
  { label: 'Número de cuenta', value: CUENTA_DEMO.numero, copiar: true },
  { label: 'Titular', value: CUENTA_DEMO.titular },
  { label: 'RUC', value: CUENTA_DEMO.ruc, copiar: true },
];

function CopiarBoton({ label, value }: { label: string; value: string }) {
  const [hecho, setHecho] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setHecho(true);
      window.setTimeout(() => setHecho(false), 2000);
    } catch {
      setHecho(false);
    }
  };
  return (
    <button
      type="button"
      onClick={() => void copiar()}
      aria-label={`Copiar ${label.toLowerCase()}`}
      className="inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center gap-1 rounded-full border border-slate-200 px-2 text-xs font-bold text-navy-900 hover:bg-slate-100"
    >
      {hecho ? <Check className="h-3.5 w-3.5 text-green-600" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
      <span className="sr-only sm:not-sr-only" aria-live="polite">{hecho ? 'Copiado' : 'Copiar'}</span>
    </button>
  );
}

export default function DatosTransferencia({ monto }: { monto?: string }) {
  return (
    <section aria-label="Datos para transferencia">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold text-navy-900">
          {monto ? `Transfiere ${monto} a esta cuenta` : 'Transfiere a esta cuenta'}
        </h3>
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">Datos de demostración</span>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 rounded-2xl bg-slate-50 px-3 py-3">
        {FILAS.map((f) => (
          <div key={f.label} className="flex min-w-0 items-center justify-between gap-1">
            <div className="min-w-0">
              <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{f.label}</dt>
              <dd className="break-words text-sm font-extrabold text-navy-900">{f.value}</dd>
            </div>
            {f.copiar ? <CopiarBoton label={f.label} value={f.value} /> : null}
          </div>
        ))}
      </dl>
    </section>
  );
}
