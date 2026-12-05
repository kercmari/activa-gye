import { useState } from 'react';
import { repo } from '../../data';
import { useAuth } from '../../auth/AuthContext';
import { useAsync } from '../profile/useAsync';
import { ErrorState, Loading } from '../ui/States';
import AgendarCita from './AgendarCita';
import PsicologoCard from './PsicologoCard';
import { vistaReal, type VistaPsicologo } from './vistas';
import type { Acceso } from './acceso';

interface Props {
  acceso: Acceso | null;
}

/**
 * Vitrina de psicólogos aprobados (solo los disponibles de verdad; sin perfiles de demostración).
 * Cada uno con «Pedir cita» → calendario y mensaje. Carga, vacío y error con «Reintentar».
 */
export default function ListaPsicologos({ acceso }: Props) {
  const { session } = useAuth();
  const preferido = session?.profile.preferred_psychologist ?? null;
  // Promesa desde el primer momento: un fallo síncrono también llega como error con «Reintentar».
  const lista = useAsync(() => Promise.resolve().then(() => repo.listPsychologists()), []);
  const [agendar, setAgendar] = useState<VistaPsicologo | null>(null);

  if (lista.status === 'loading') return <Loading text="Cargando psicólogos…" />;
  if (lista.status === 'error') return <ErrorState message={lista.message} onRetry={lista.reload} />;

  if (lista.data.length === 0) {
    return (
      <section aria-label="Pronto disponible" className="rounded-[1.75rem] bg-white p-6 text-center shadow-xl shadow-navy-900/5">
        <p className="font-extrabold text-navy-900">Pronto disponible</p>
        <p className="mt-2 text-slate-600">Aún no hay psicólogos disponibles para pedir una cita.</p>
      </section>
    );
  }
  const vistas = lista.data.map(vistaReal);

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {vistas.map((vista) => (
          <PsicologoCard
            key={vista.id}
            vista={vista}
            acceso={acceso}
            preferido={vista.id === preferido}
            onAgendar={() => setAgendar(vista)}
          />
        ))}
      </div>
      {agendar ? (
        <AgendarCita
          profesional={{ id: agendar.id, full_name: agendar.nombre }}
          tipo="psicologia"
          onDone={() => setAgendar(null)}
        />
      ) : null}
    </>
  );
}
