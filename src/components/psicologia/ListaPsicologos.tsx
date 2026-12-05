import { useState } from 'react';
import { repo } from '../../data';
import { useAuth } from '../../auth/AuthContext';
import { PSICOLOGOS_DEMO } from '../../data/psicologos';
import { useAsync } from '../profile/useAsync';
import { ErrorState, Loading } from '../ui/States';
import AgendarCita from './AgendarCita';
import PsicologoCard from './PsicologoCard';
import { vistaDemo, vistaReal, type VistaPsicologo } from './vistas';
import type { Acceso } from './acceso';

interface Props {
  acceso: Acceso | null;
}

/**
 * Vitrina de psicólogos aprobados. Si no hay ninguno, muestra los 6 perfiles de demostración
 * (nunca agendan). Carga, vacío y error con «Reintentar».
 */
export default function ListaPsicologos({ acceso }: Props) {
  const { session } = useAuth();
  const preferido = session?.profile.preferred_psychologist ?? null;
  // Promesa desde el primer momento: un fallo síncrono también llega como error con «Reintentar».
  const lista = useAsync(() => Promise.resolve().then(() => repo.listPsychologists()), []);
  const [agendar, setAgendar] = useState<VistaPsicologo | null>(null);

  if (lista.status === 'loading') return <Loading text="Cargando psicólogos…" />;
  if (lista.status === 'error') return <ErrorState message={lista.message} onRetry={lista.reload} />;

  const demo = lista.data.length === 0;
  const vistas = demo ? PSICOLOGOS_DEMO.map(vistaDemo) : lista.data.map(vistaReal);

  return (
    <>
      {demo ? (
        <p className="mb-6">
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">Perfiles de demostración</span>
        </p>
      ) : null}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {vistas.map((vista) => (
          <PsicologoCard
            key={vista.id}
            vista={vista}
            acceso={acceso}
            preferido={!vista.demo && vista.id === preferido}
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
