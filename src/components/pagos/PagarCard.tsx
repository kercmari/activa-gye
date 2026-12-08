import type { Invoice } from '../../data/types';
import DatosTransferencia from '../plan/DatosTransferencia';
import ComprobanteForm from './ComprobanteForm';

/**
 * Una sola tarjeta para pagar el plan: cuenta, monto y comprobante juntos, sin tener que bajar.
 * La usan el paso 2 de «Planes y pago» y el bloque de suscripción pendiente de «Plan y pagos».
 */
export default function PagarCard({ invoice, monto, onSent }: { invoice: Invoice; monto: string; onSent: (inv: Invoice) => void }) {
  return (
    <section aria-label="Suscripción pendiente" className="space-y-4 rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5 md:p-6">
      <div>
        <h2 className="display text-2xl text-navy-900">Paga y envía tu comprobante</h2>
        <p className="mt-1 text-sm text-slate-600">Transfiere, sube el comprobante y activamos tu plan al revisarlo.</p>
      </div>
      <DatosTransferencia monto={monto} />
      <ComprobanteForm invoice={invoice} onSent={onSent} />
    </section>
  );
}
