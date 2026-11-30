import { Info } from 'lucide-react';

/** Nota bajo el precio u horario de un lugar cuyos datos aún no confirmó la admin (verified_at nulo). */
export default function DatoReferencial() {
  return (
    <p role="note" className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500">
      <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Dato referencial · confirma con el lugar</span>
    </p>
  );
}
