/** Datos para pagar por transferencia (cuenta de demostración) con botones para copiar e íconos de los medios de pago. */
import { useState } from 'react';
import { Banknote, Check, Copy, CreditCard, Landmark, Smartphone } from 'lucide-react';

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
  { label: 'Tipo de cuenta', value: CUENTA_DEMO.tipo },
  { label: 'Número de cuenta', value: CUENTA_DEMO.numero, copiar: true },
  { label: 'Titular', value: CUENTA_DEMO.titular, copiar: true },
  { label: 'RUC', value: CUENTA_DEMO.ruc, copiar: true },
];

const MEDIOS = [
  { icon: Landmark, label: 'Transferencia bancaria', on: true },
  { icon: Banknote, label: 'Depósito en ventanilla', on: true },
  { icon: Smartphone, label: 'Pago desde la app del banco', on: true },
  { icon: CreditCard, label: 'Tarjeta (próximamente)', on: false },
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
      className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-xs font-bold text-navy-900 hover:bg-slate-100"
    >
      {hecho ? <Check className="h-3.5 w-3.5 text-green-600" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
      {hecho ? 'Copiado' : 'Copiar'}
    </button>
  );
}

export default function DatosTransferencia({ monto }: { monto?: string }) {
  return (
    <section aria-label="Datos para transferencia" className="rounded-[1.75rem] border border-brand-blue/20 bg-white p-6 shadow-xl shadow-navy-900/5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="eyebrow text-brand-orange">Cómo pagar</p>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">Datos de demostración</span>
      </div>
      <h3 className="display mt-2 text-xl text-navy-900">
        {monto ? `Transfiere ${monto} a esta cuenta` : 'Transfiere a esta cuenta'}
      </h3>

      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Medios de pago">
        {MEDIOS.map(({ icon: Icon, label, on }) => (
          <li
            key={label}
            className={`inline-flex items-center gap-2 rounded-2xl px-3 py-2 text-sm font-semibold ${on ? 'bg-brand-blue/10 text-navy-900' : 'bg-slate-100 text-slate-400'}`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </li>
        ))}
      </ul>

      <dl className="mt-5 divide-y divide-slate-100 rounded-2xl bg-slate-50 px-4">
        {FILAS.map((f) => (
          <div key={f.label} className="flex items-center justify-between gap-3 py-3">
            <div>
              <dt className="text-xs font-bold uppercase tracking-wide text-slate-500">{f.label}</dt>
              <dd className="font-extrabold text-navy-900">{f.value}</dd>
            </div>
            {f.copiar ? <CopiarBoton label={f.label} value={f.value} /> : null}
          </div>
        ))}
      </dl>

      <ol className="mt-5 list-decimal space-y-1 pl-5 text-sm text-slate-600">
        <li>Haz la transferencia o el depósito por el valor de tu plan.</li>
        <li>En <strong>Mi plan → Plan y pagos</strong> sube la foto o el PDF del comprobante y escribe su número.</li>
        <li>La administradora confirma el pago y se activa tu plan con tu nutricionista.</li>
      </ol>
    </section>
  );
}
