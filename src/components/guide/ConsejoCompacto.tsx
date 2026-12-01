import { createElement, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { GuideEntry } from '../../data';
import { categoryIcon } from './guideModel';

/** Un consejo: ícono de su categoría, título, resumen y un botón que despliega Sí / Evita / Pasos. */
export default function ConsejoCompacto({ entry }: { entry: GuideEntry }) {
  const [abierto, setAbierto] = useState(false);
  const detalleId = `consejo-detalle-${entry.id}`;

  return (
    <article className="rounded-2xl border border-slate-100 p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-brand-blue">
          {createElement(categoryIcon(entry.category), { className: 'size-5', 'aria-hidden': true })}
        </span>
        <div className="min-w-0">
          <h3 className="font-bold text-navy-900">{entry.title}</h3>
          {entry.summary ? <p className="mt-1 text-sm text-slate-600">{entry.summary}</p> : null}
        </div>
      </div>

      <button
        type="button"
        aria-expanded={abierto}
        aria-controls={detalleId}
        onClick={() => setAbierto((v) => !v)}
        className="mt-3 inline-flex items-center gap-1 text-sm font-extrabold text-brand-blue hover:underline"
      >
        Ver consejo
        <ChevronDown aria-hidden="true" className={`size-4 transition-transform ${abierto ? 'rotate-180' : ''}`} />
      </button>

      <div id={detalleId} hidden={!abierto} className="mt-3 space-y-3 text-sm">
        {entry.do_items.length > 0 ? (
          <div>
            <h4 className="font-extrabold text-emerald-800">Sí</h4>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-emerald-950">
              {entry.do_items.map((item, i) => <li key={`${i}-${item}`}>{item}</li>)}
            </ul>
          </div>
        ) : null}
        {entry.avoid_items.length > 0 ? (
          <div>
            <h4 className="font-extrabold text-red-800">Evita</h4>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-red-950">
              {entry.avoid_items.map((item, i) => <li key={`${i}-${item}`}>{item}</li>)}
            </ul>
          </div>
        ) : null}
        {entry.steps.length > 0 ? (
          <div>
            <h4 className="font-extrabold text-navy-900">Pasos</h4>
            <ol className="mt-1 list-decimal space-y-1 pl-5 text-navy-900">
              {entry.steps.map((step, i) => <li key={`${i}-${step}`}>{step}</li>)}
            </ol>
          </div>
        ) : null}
      </div>
    </article>
  );
}
