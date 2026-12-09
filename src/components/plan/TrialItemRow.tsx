import { useState } from 'react';
import { Dumbbell, Target, Utensils, ChevronDown, type LucideIcon } from 'lucide-react';
import type { TrialItem, TrialItemKind } from '../../data';
import { errorMessage } from '../ui/States';
import { CheckDibujado } from '../motion/CheckDibujado';
import MealDetail from './MealDetail';

const KIND: Record<TrialItemKind, { label: string; icon: LucideIcon }> = {
  comida: { label: 'Comida', icon: Utensils },
  rutina: { label: 'Rutina', icon: Dumbbell },
  habito: { label: 'Hábito', icon: Target },
};

export interface TrialItemRowProps {
  item: TrialItem;
  /** true si el día está cerrado o ya completo: no se puede marcar. */
  disabled: boolean;
  onToggle: (done: boolean) => Promise<void>;
}

/** Un ítem del día: casilla, hora, tipo y detalle desplegable. */
export function TrialItemRow({ item, disabled, onToggle }: TrialItemRowProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // true solo tras marcar en esta sesión: así la marca se dibuja al marcar y no al cargar la página.
  const [marcadoAhora, setMarcadoAhora] = useState(false);
  const { label, icon: Icon } = KIND[item.kind];
  const detailId = `detalle-${item.id}`;

  const toggle = async () => {
    setBusy(true);
    setError(null);
    if (!item.done) setMarcadoAhora(true);
    try {
      await onToggle(!item.done);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="h-full w-56 shrink-0 snap-start rounded-2xl border border-slate-200 bg-white p-3 md:w-auto">
      <div className="flex items-start gap-3">
        <span className="relative mt-1 h-5 w-5 shrink-0">
          <input
            id={`item-${item.id}`}
            type="checkbox"
            checked={item.done}
            disabled={disabled || busy}
            onChange={() => void toggle()}
            className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer appearance-none rounded-md opacity-0 disabled:cursor-not-allowed"
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 flex items-center justify-center rounded-md border-2 text-white transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand-blue ${
              item.done ? 'border-brand-orange bg-brand-orange' : 'border-slate-300 bg-white'
            }`}
          >
            {item.done ? <CheckDibujado animar={marcadoAhora} /> : null}
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <label htmlFor={`item-${item.id}`} className="block cursor-pointer">
            <span className="flex flex-wrap items-center gap-x-2 text-[0.7rem] font-bold text-slate-500">
              <span>{item.at_time}</span>
              <span className="inline-flex items-center gap-1">
                <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                {label}
              </span>
            </span>
            <span className={`mt-1 line-clamp-2 block text-sm font-bold ${item.done ? 'text-slate-400 line-through' : 'text-navy-900'}`}>
              {item.title}
            </span>
          </label>
          {item.detail ? (
            <>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={detailId}
                onClick={() => setOpen((v) => !v)}
                className="-ml-1 mt-0.5 inline-flex min-h-11 items-center gap-1 rounded-lg px-1 text-xs font-bold text-brand-blue hover:underline"
              >
                {open ? 'Ocultar detalle' : 'Ver detalle'}
                <ChevronDown aria-hidden="true" className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} />
              </button>
              {open ? (
                <div className="mt-2">
                  <MealDetail id={detailId} text={item.detail} />
                </div>
              ) : null}
            </>
          ) : null}
          {error ? (
            <p role="alert" className="mt-2 text-sm font-semibold text-red-700">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </li>
  );
}

export default TrialItemRow;
