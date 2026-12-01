/** Paso 2 del pago: nutricionistas con cupo (con valoración) o «Que VITGO me asigne uno». */
import { useId } from 'react';
import { repo } from '../../data';
import type { NutritionistOption } from '../../data/types';
import { useAsync } from '../profile/useAsync';
import { ErrorState, Loading } from '../ui/States';
import { Stars } from '../reviews/Stars';

interface Props {
  value: string | null;
  onChange: (id: string | null) => void;
  /** Oculta la opción «Que VITGO me asigne uno» (cambio de nutricionista). Por defecto, se muestra. */
  sinVitgo?: boolean;
  /** Quita de la lista a este nutricionista (el actual). */
  excluir?: string;
}

export default function ElegirNutricionista({ value, onChange, sinVitgo = false, excluir }: Props) {
  const grupo = useId();
  const state = useAsync(() => repo.listAvailableNutritionists(), []);

  if (state.status === 'loading') return <Loading text="Buscando nutricionistas con cupo…" />;
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={state.reload} />;

  const lista = state.data.filter((n) => n.id !== excluir);
  return (
    <fieldset className="space-y-3">
      <legend className="mb-3 text-sm font-bold text-navy-900">Elige con quién quieres trabajar</legend>
      {lista.length === 0 ? (
        <p className="rounded-2xl bg-slate-100 px-4 py-3 text-sm text-slate-700">
          {sinVitgo ? 'Por ahora no hay nutricionistas con cupo' : 'Por ahora no hay nutricionistas con cupo; VITGO te asignará uno.'}
        </p>
      ) : null}
      <ul className="space-y-3">
        {lista.map((n) => (
          <li key={n.id}>
            <OpcionNutricionista grupo={grupo} nutri={n} checked={value === n.id} onChange={() => onChange(n.id)} />
          </li>
        ))}
        {sinVitgo ? null : (
          <li>
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-4">
              <input
                type="radio"
                name={grupo}
                className="peer sr-only"
                checked={value === null}
                onChange={() => onChange(null)}
              />
              <span className="mt-0.5 h-4 w-4 shrink-0 rounded-full border-2 border-slate-400 peer-checked:border-[5px] peer-checked:border-brand-blue peer-focus-visible:ring-2 peer-focus-visible:ring-brand-blue/40" aria-hidden="true" />
              <span>
                <span className="block font-extrabold text-navy-900">Que VITGO me asigne uno</span>
                <span className="block text-sm text-slate-600">VITGO elige por ti un nutricionista con cupo.</span>
              </span>
            </label>
          </li>
        )}
      </ul>
    </fieldset>
  );
}

function OpcionNutricionista({ grupo, nutri, checked, onChange }: {
  grupo: string;
  nutri: NutritionistOption;
  checked: boolean;
  onChange: () => void;
}) {
  const resenas = nutri.rating.count;
  const promedio = nutri.rating.average;
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 has-[:checked]:border-brand-blue has-[:checked]:ring-2 has-[:checked]:ring-brand-blue/20">
      <input type="radio" name={grupo} className="peer sr-only" checked={checked} onChange={onChange} />
      <span className="mt-0.5 h-4 w-4 shrink-0 rounded-full border-2 border-slate-400 peer-checked:border-[5px] peer-checked:border-brand-blue peer-focus-visible:ring-2 peer-focus-visible:ring-brand-blue/40" aria-hidden="true" />
      {nutri.avatar_url ? (
        <img src={nutri.avatar_url} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
      ) : (
        <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-blue/10 font-extrabold text-navy-900">
          {nutri.full_name.trim().charAt(0).toUpperCase() || '?'}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block break-words font-extrabold text-navy-900">{nutri.full_name}</span>
        <span className="mt-1 block text-sm">
          {promedio !== null && resenas > 0 ? (
            <span className="inline-flex flex-wrap items-center gap-2">
              <Stars value={promedio} />
              <span className="text-slate-600">{`${resenas} ${resenas === 1 ? 'reseña' : 'reseñas'}`}</span>
            </span>
          ) : (
            <span className="text-slate-600">Sin reseñas aún</span>
          )}
        </span>
        <span className="mt-1 block text-sm font-bold text-brand-blue">{`Cupos libres: ${nutri.free_slots}`}</span>
      </span>
    </label>
  );
}
