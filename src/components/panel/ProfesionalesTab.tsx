import { useState } from 'react';
import { repo, type PatientSubscription } from '../../data';
import { usePhase } from '../../auth/SettingsContext';
import { PSICOLOGOS_DEMO } from '../../data/psicologos';
import PsicologoCard from '../psicologia/PsicologoCard';
import { useAsync } from '../profile/useAsync';
import { LinkButton } from '../ui/Button';
import { ErrorState, Loading } from '../ui/States';
import CambiarNutricionista from './CambiarNutricionista';
import MiNutricionistaTab from './MiNutricionistaTab';

/** Suscripción activa y vigente (current_period_end en el futuro). */
export function suscripcionVigente(sub: PatientSubscription | null, ahora: number = Date.now()): boolean {
  if (sub?.status !== 'activa' || !sub.current_period_end) return false;
  return Date.parse(sub.current_period_end) > ahora;
}

/** Pestaña «Profesionales» (Mi panel, fase 2): nutricionista y, con la fase 3, psicólogos. */
export default function ProfesionalesTab() {
  const fase3 = usePhase(3);
  // Sube al cambiar de nutricionista: recarga la suscripción y la pestaña «Tu nutricionista».
  const [version, setVersion] = useState(0);
  const sub = useAsync(() => repo.getMyPatientSubscription(), [version]);

  return (
    <div className="space-y-8">
      <section aria-labelledby="tu-nutricionista-titulo">
        <h2 id="tu-nutricionista-titulo" className="display mb-6 text-2xl text-navy-900">Tu nutricionista</h2>

        {sub.status === 'loading' ? <Loading text="Cargando tu suscripción…" /> : null}
        {sub.status === 'error' ? <ErrorState message={sub.message} onRetry={sub.reload} /> : null}
        {sub.status === 'ok' && suscripcionVigente(sub.data) ? (
          <CambiarNutricionista actual={sub.data?.nutritionist_id ?? null} onCambiado={() => setVersion((v) => v + 1)} />
        ) : null}
        {sub.status === 'ok' && !suscripcionVigente(sub.data) ? (
          <Franja texto="Suscríbete para elegir tu nutricionista" />
        ) : null}

        <div className="mt-6">
          <MiNutricionistaTab key={version} />
        </div>
      </section>

      {fase3 ? (
        <section aria-labelledby="psicologos-titulo">
          {sub.status === 'loading' ? <Loading text="Cargando psicólogos…" /> : null}
          {sub.status === 'error' ? <ErrorState message={sub.message} onRetry={sub.reload} /> : null}
          {sub.status === 'ok' && suscripcionVigente(sub.data) ? (
            <>
              <h2 id="psicologos-titulo" className="display mb-6 text-2xl text-navy-900">Elige tu psicólogo</h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {PSICOLOGOS_DEMO.map((psicologo) => (
                  <PsicologoCard key={psicologo.id} psicologo={psicologo} />
                ))}
              </div>
            </>
          ) : null}
          {sub.status === 'ok' && !suscripcionVigente(sub.data) ? (
            <>
              <h2 id="psicologos-titulo" className="sr-only">Psicólogos</h2>
              <Franja texto="Suscríbete para elegir tu psicólogo" />
            </>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

/** Franja que lleva a pagar la suscripción (pestaña «Suscripción y pagos»). */
function Franja({ texto }: { texto: string }) {
  return (
    <section aria-label="Suscripción" className="flex flex-wrap items-center justify-between gap-4 rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
      <p className="font-extrabold text-navy-900">{texto}</p>
      <LinkButton to="/mi-panel?tab=pagos" variant="primary">Suscribirme</LinkButton>
    </section>
  );
}
