import { createElement, useState } from 'react';
import { Link } from 'react-router';
import { ChevronDown } from 'lucide-react';
import { repo, type GuideEntry } from '../../data';
import { useAsync } from '../profile/useAsync';
import { ErrorState, Loading } from '../ui/States';
import { categoryIcon, consejosDeLaSemana } from './guideModel';

/** Columna «Consejos de esta semana» de Hoy y Agenda: tres consejos compactos de la guía publicada. */
export default function GuiaSemanal({ semana }: { semana: number }) {
  const guia = useAsync(() => repo.listGuide());

  if (guia.status === 'loading') return <Loading text="Cargando consejos…" />;
  if (guia.status === 'error') return <ErrorState message={guia.message} onRetry={guia.reload} />;

  const consejos = consejosDeLaSemana(guia.data, semana);
  if (consejos.length === 0) return null;

  return (
    <aside aria-labelledby="guia-semanal-titulo" className="rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
      <p className="eyebrow !text-brand-blue">Guía VITGO</p>
      <h2 id="guia-semanal-titulo" className="display mt-1 text-2xl text-navy-900">Consejos de esta semana</h2>
      <ul className="mt-5 space-y-3">
        {consejos.map((entry) => (
          <li key={entry.id}>
            <ConsejoCompacto entry={entry} />
          </li>
        ))}
      </ul>
      <Link
        to="/guia"
        className="mt-5 inline-flex text-sm font-extrabold text-brand-blue underline-offset-4 hover:underline"
      >
        Ver toda la guía
      </Link>
      <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
        Contenido general; no reemplaza a tu nutricionista.
      </p>
    </aside>
  );
}

/** Un consejo: ícono de su categoría, título, resumen y un botón que despliega Sí / Evita / Pasos. */
function ConsejoCompacto({ entry }: { entry: GuideEntry }) {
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
