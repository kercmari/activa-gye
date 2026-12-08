import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Search } from 'lucide-react';
import { repo, type GuideCategory, type GuideEntry } from '../data';
import { useAuth } from '../auth/AuthContext';
import PageHeader from '../components/ui/PageHeader';
import { Loading, EmptyState, ErrorState } from '../components/ui/States';
import { useAsync } from '../components/profile/useAsync';
import GuideEntryCard from '../components/guide/GuideEntryCard';
import { GUIDE_CATEGORIES, countByCategory, filterGuide } from '../components/guide/guideModel';

type Filter = GuideCategory | 'todas';

const NO_ENTRIES: GuideEntry[] = [];

/** Guía de nutrición pública: chips por categoría, buscador y tarjetas Sí / Evita. */
export default function GuiaPage() {
  const { session } = useAuth();
  const guide = useAsync(() => repo.listGuide());
  const [category, setCategory] = useState<Filter>('todas');
  const [query, setQuery] = useState('');
  const arriba = useVolverArriba();
  const inicioLista = useRef<HTMLDivElement>(null);

  const entries = guide.status === 'ok' ? guide.data : NO_ENTRIES;
  const counts = useMemo(() => countByCategory(entries), [entries]);
  const visible = useMemo(() => filterGuide(entries, category, query), [entries, category, query]);

  const resetFilters = () => {
    setCategory('todas');
    setQuery('');
  };

  // Al cambiar de categoría desde abajo, la lista vuelve a empezar justo bajo los chips.
  const elegirCategoria = (c: Filter) => {
    setCategory(c);
    const lista = inicioLista.current;
    if (lista && lista.getBoundingClientRect().top < 0) lista.scrollIntoView?.({ block: 'start' });
  };

  return (
    <>
      <PageHeader
        eyebrow="Guía"
        title="Guía de nutrición VITGO"
        subtitle="Consejos prácticos para comer mejor cada día: qué sí y qué evitar, y cómo hacerlo paso a paso."
        back={session ? '/mi-plan/hoy' : '/'}
      >
        <p className="mt-6 inline-flex rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-slate-200">
          Contenido general; no reemplaza a tu nutricionista.
        </p>
      </PageHeader>

      <section className="bg-surface">
        <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 md:py-14">
          {guide.status === 'loading' ? <Loading text="Cargando la guía…" /> : null}

          {guide.status === 'error' ? (
            <ErrorState message={guide.message} onRetry={guide.reload} />
          ) : null}

          {guide.status === 'ok' && entries.length === 0 ? (
            <EmptyState
              title="Aún no hay entradas en la guía"
              text="Estamos preparando el contenido. Vuelve pronto."
              action={{ label: 'Volver al inicio', to: '/' }}
            />
          ) : null}

          {guide.status === 'ok' && entries.length > 0 ? (
            <>
              <div className="space-y-5">
                {/* Chips fijos bajo la barra superior: en el celular se deslizan en una sola fila. */}
                <div className="sticky top-[4.25rem] z-20 -mx-4 bg-surface/95 px-4 py-2 backdrop-blur">
                  <div role="group" aria-label="Categorías" className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                    <CategoryChip
                      label={`Todas (${entries.length})`}
                      active={category === 'todas'}
                      onClick={() => elegirCategoria('todas')}
                    />
                    {GUIDE_CATEGORIES.map((c) => (
                      <CategoryChip
                        key={c.key}
                        label={`${c.label} (${counts[c.key]})`}
                        active={category === c.key}
                        onClick={() => elegirCategoria(c.key)}
                      />
                    ))}
                  </div>
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    type="search"
                    placeholder="Buscar en la guía…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Buscar en la guía"
                    className="w-full rounded-full border border-slate-200 bg-white py-3 pl-12 pr-5 text-navy-900 outline-none placeholder:text-slate-400 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20"
                  />
                </div>
              </div>

              <div ref={inicioLista} className="scroll-mt-32" />
              {visible.length === 0 ? (
                <EmptyState
                  title="Ningún resultado"
                  text="Prueba con otra palabra o quita el filtro de categoría."
                  action={{ label: 'Ver toda la guía', onClick: resetFilters }}
                />
              ) : (
                <div className="grid gap-6">
                  {visible.map((entry) => <GuideEntryCard key={entry.id} entry={entry} />)}
                </div>
              )}
            </>
          ) : null}
        </div>
      </section>

      {arriba ? (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-6 right-4 z-30 inline-flex min-h-11 items-center gap-2 rounded-full bg-navy-900 px-4 py-2 text-sm font-bold text-white shadow-xl hover:bg-navy-800"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
          Volver arriba
        </button>
      ) : null}
    </>
  );
}

/** true cuando la página bajó más de una pantalla: entonces se ofrece «Volver arriba». */
function useVolverArriba(): boolean {
  const [ver, setVer] = useState(false);
  useEffect(() => {
    const onScroll = () => setVer(window.scrollY > window.innerHeight);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return ver;
}

function CategoryChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={[
        'inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition-colors',
        active ? 'bg-navy-900 text-white' : 'bg-white text-navy-900 shadow-sm hover:bg-sky-50',
      ].join(' ')}
    >
      {label}
    </button>
  );
}
