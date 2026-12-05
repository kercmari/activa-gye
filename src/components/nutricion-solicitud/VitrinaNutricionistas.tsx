import { useState } from 'react';
import { repo, type NutritionistCard as NutricionistaVitrina } from '../../data';
import { useAsync } from '../profile/useAsync';
import { ErrorState, Loading } from '../ui/States';
import NutricionistaCard from './NutricionistaCard';
import SolicitarNutricionista from './SolicitarNutricionista';

interface Props {
  /** Texto debajo del título (p. ej. cuando ya hay una solicitud abierta). */
  nota?: string;
  /** Texto inicial del mensaje de cada solicitud (p. ej. «Para el lunes…: »). */
  mensajeInicial?: string;
}

/** Vitrina «Elige tu nutricionista»: nutricionistas aprobados, cada uno con su botón «Solicitar». */
export default function VitrinaNutricionistas({ nota, mensajeInicial }: Props) {
  const lista = useAsync(() => repo.listNutritionists(), []);
  const [elegido, setElegido] = useState<NutricionistaVitrina | null>(null);

  return (
    <section aria-labelledby="vitrina-nutricionistas-titulo" className="space-y-6">
      <div>
        <h3 id="vitrina-nutricionistas-titulo" className="display text-2xl text-navy-900">Elige tu nutricionista</h3>
        {nota ? <p className="mt-2 text-slate-600">{nota}</p> : null}
      </div>

      {lista.status === 'loading' ? <Loading text="Cargando nutricionistas…" /> : null}
      {lista.status === 'error' ? <ErrorState message={lista.message} onRetry={lista.reload} /> : null}
      {lista.status === 'ok' && lista.data.length === 0 ? (
        <section aria-label="Pronto disponible" className="rounded-[1.75rem] bg-white p-6 text-center shadow-xl shadow-navy-900/5">
          <p className="font-extrabold text-navy-900">Pronto disponible</p>
          <p className="mt-2 text-slate-600">Aún no hay nutricionistas aprobados para elegir.</p>
        </section>
      ) : null}
      {lista.status === 'ok' && lista.data.length > 0 ? (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {lista.data.map((nutri) => (
            <li key={nutri.id}>
              <NutricionistaCard nutri={nutri} onSolicitar={setElegido} />
            </li>
          ))}
        </ul>
      ) : null}

      {elegido ? <SolicitarNutricionista nutri={elegido} onDone={() => setElegido(null)} mensajeInicial={mensajeInicial} /> : null}
    </section>
  );
}
