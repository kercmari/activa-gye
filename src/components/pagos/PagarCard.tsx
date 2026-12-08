import type { Invoice } from '../../data/types';
import DatosTransferencia from '../plan/DatosTransferencia';
import ComprobanteForm from './ComprobanteForm';

/**
 * Una sola tarjeta para pagar el plan: cuenta, monto y comprobante juntos, sin tener que bajar.
 * La usan el paso 2 de «Planes y pago» y el bloque de suscripción pendiente de «Plan y pagos».
 */
export default function PagarCard({ invoice, monto, onSent }: { invoice: Invoice; monto: string; onSent: (inv: Invoice) => void }) {
  return (
    <section aria-label="Suscripción pendiente" className="space-y-3 rounded-[1.75rem] bg-white p-4 shadow-xl shadow-navy-900/5 md:p-6">
      <h2 className="display text-xl text-navy-900 md:text-2xl">Paga y envía tu comprobante</h2>
      <DatosTransferencia monto={monto} />
      <ComprobanteForm invoice={invoice} onSent={onSent} />
      <p className="text-xs text-slate-500">Activamos tu plan al revisar el comprobante.</p>
    </section>
  );
}
