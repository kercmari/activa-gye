import { Link } from 'react-router';
import { BookOpen } from 'lucide-react';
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

  if (compacta) {
    return (
      <aside aria-labelledby="guia-del-dia-titulo" className="mt-5 border-t border-slate-100 pt-4">
        {contenido}
      </aside>
    );
  }

  return (
    <aside aria-labelledby="guia-del-dia-titulo" className="rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
      {contenido}
    </aside>
  );
}
