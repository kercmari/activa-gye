import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { BookOpen, X } from 'lucide-react';
import { repo } from '../../data';
import { useAsync } from '../profile/useAsync';
import { ErrorState, Loading } from '../ui/States';
import ConsejoCompacto from './ConsejoCompacto';
import { consejoDelDia } from './guideModel';

interface GuiaDelDiaProps {
  dia: number;
  /** Variante para dentro de otra tarjeta: sin tarjeta propia, eyebrow «Consejo del día», sin estados de carga ni error. */
  compacta?: boolean;
}

/** «Guía de hoy» dentro del registro diario: UN consejo de la guía publicada, según el día del plan. */
export default function GuiaDelDia({ dia, compacta = false }: GuiaDelDiaProps) {
  const guia = useAsync(() => repo.listGuide());

  if (guia.status === 'loading') return compacta ? null : <Loading text="Cargando la guía de hoy…" />;
  if (guia.status === 'error') return compacta ? null : <ErrorState message={guia.message} onRetry={guia.reload} />;

  const consejo = consejoDelDia(guia.data, dia);
  if (consejo === null) return null;

  const contenido = (
    <>
      {compacta ? (
        <p className="eyebrow !text-brand-blue inline-flex items-center gap-2">
          <BookOpen aria-hidden="true" className="size-4" />
          Consejo del día
        </p>
      ) : (
        <p className="eyebrow !text-brand-blue inline-flex items-center gap-2">
          <BookOpen aria-hidden="true" className="size-4" />
          Guía de hoy · Día {dia}
        </p>
      )}
      <h2 id="guia-del-dia-titulo" className="sr-only">Guía de hoy</h2>
      <div className="mt-4">
        <ConsejoCompacto entry={consejo} />
      </div>
      <Link
        to="/guia"
        className="mt-5 inline-flex text-sm font-extrabold text-brand-blue underline-offset-4 hover:underline"
      >
        Ver toda la guía
      </Link>
      <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
        Contenido general; no reemplaza a tu nutricionista.
      </p>
    </>
  );

  // Compacta (dentro de Hoy): una línea que abre el consejo en una ventana encima (sin ir a otra pantalla).
  if (compacta) return <ConsejoEnVentana titulo={consejo.title}><ConsejoCompacto entry={consejo} /></ConsejoEnVentana>;

  return (
    <aside aria-labelledby="guia-del-dia-titulo" className="rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
      {contenido}
    </aside>
  );
}

/** Línea «Consejo del día: …» que abre una ventana con el consejo. Esc, la X o tocar fuera la cierran. */
function ConsejoEnVentana({ titulo, children }: { titulo: string; children: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const tituloId = useId();
  const cerrarRef = useRef<HTMLButtonElement>(null);
  const abrirRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!abierto) return;
    cerrarRef.current?.focus();
    const alTeclear = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false); };
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [abierto]);

  const cerrar = () => { setAbierto(false); abrirRef.current?.focus(); };

  return (
    <aside aria-label="Consejo del día" className="mt-4 border-t border-slate-100 pt-3">
      <button
        ref={abrirRef}
        type="button"
        onClick={() => setAbierto(true)}
        aria-haspopup="dialog"
        className="inline-flex items-center gap-2 text-left text-sm text-slate-600 hover:text-navy-900"
      >
        <BookOpen aria-hidden="true" className="size-4 shrink-0 text-brand-blue" />
        <span><span className="font-bold text-navy-900">Consejo del día:</span> {titulo}</span>
      </button>
      {abierto ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy-950/60 p-4 sm:items-center" onClick={cerrar}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={tituloId}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <p id={tituloId} className="inline-flex items-center gap-2 font-bold text-navy-900">
                <BookOpen aria-hidden="true" className="size-4 text-brand-blue" />
                Consejo del día
              </p>
              <button
                ref={cerrarRef}
                type="button"
                onClick={cerrar}
                aria-label="Cerrar"
                className="-mr-1 -mt-1 inline-flex h-9 w-9 items-center justify-center rounded-full text-navy-900 hover:bg-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-3">{children}</div>
            <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">Contenido general; no reemplaza a tu nutricionista.</p>
          </div>
        </div>
      ) : null}
    </aside>
  );
}
