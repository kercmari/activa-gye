/** Pestañas accesibles con contador (role=tablist/tab/tabpanel). Flechas, Inicio y Fin mueven el foco. */
import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';

export interface Pestana<T extends string> {
  id: T;
  label: string;
  /** Número junto al nombre (se omite si es undefined). */
  count?: number;
}

interface Props<T extends string> {
  pestanas: Pestana<T>[];
  value: T;
  onChange: (id: T) => void;
  /** Nombre accesible de la lista de pestañas. */
  label: string;
  /** Algo al lado de las pestañas (p. ej. «Actualizar»); va fuera de la lista de pestañas. */
  extra?: ReactNode;
  /** Línea corta bajo las pestañas que explica solo la pestaña abierta. */
  ayuda?: ReactNode;
  children: ReactNode;
}

export default function Pestanas<T extends string>({ pestanas, value, onChange, label, extra, ayuda, children }: Props<T>) {
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = pestanas.length;
    let t = -1;
    if (e.key === 'ArrowRight') t = (i + 1) % n;
    else if (e.key === 'ArrowLeft') t = (i - 1 + n) % n;
    else if (e.key === 'Home') t = 0;
    else if (e.key === 'End') t = n - 1;
    if (t < 0) return;
    e.preventDefault();
    onChange(pestanas[t].id);
    refs.current[t]?.focus();
  };
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <div role="tablist" aria-label={label} className="flex min-w-0 flex-1 flex-wrap gap-1 rounded-2xl bg-white p-1.5 shadow-xl shadow-navy-900/5">
            {pestanas.map((p, i) => {
              const activa = p.id === value;
              return (
                <button
                  key={p.id}
                  ref={(el) => { refs.current[i] = el; }}
                  type="button"
                  role="tab"
                  id={`${base}-tab-${p.id}`}
                  aria-label={p.count !== undefined ? `${p.label} (${p.count})` : undefined}
                  aria-selected={activa}
                  aria-controls={`${base}-panel`}
                  tabIndex={activa ? 0 : -1}
                  onClick={() => onChange(p.id)}
                  onKeyDown={(e) => onKey(e, i)}
                  className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-extrabold transition-colors sm:flex-none sm:px-4 ${
                    activa ? 'bg-navy-900 text-white' : 'text-navy-900 hover:bg-slate-100'
                  }`}
                >
                  {p.label}
                  {p.count !== undefined ? (
                    <span aria-hidden="true" className={`rounded-full px-2 py-0.5 text-xs ${activa ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                      {p.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {extra}
        </div>
        {ayuda ? <p className="px-1 text-sm text-slate-500">{ayuda}</p> : null}
      </div>
      <div
        role="tabpanel"
        id={`${base}-panel`}
        aria-labelledby={`${base}-tab-${value}`}
        tabIndex={0}
        className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-orange"
      >
        {children}
      </div>
    </div>
  );
}
