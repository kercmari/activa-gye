/**
 * Pestaña «Mi ficha»: carga la ficha (cargando / error / formulario) y muestra el estado inicial.
 * Primera ficha guardada: crea la semana gratis y lleva a Hoy (si no se puede crear, Hoy muestra por qué).
 */
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { repo, type PatientIntake } from '../../data';
import { useAuth } from '../../auth/AuthContext';
import { useAsync } from '../profile/useAsync';
import { ErrorState, Loading } from '../ui/States';
import FichaForm from './FichaForm';
import EstadoInicial from './EstadoInicial';

export default function FichaTab() {
  const { session, refresh } = useAuth();
  const intake = useAsync(() => repo.getMyIntake(), []);
  // Ficha recién guardada: reemplaza la cargada sin volver a mostrar «Cargando».
  const [saved, setSaved] = useState<PatientIntake | null>(null);
  const navigate = useNavigate();
  const [preparando, setPreparando] = useState(false);

  if (!session) return null;

  if (preparando) return <Loading text="Preparando tu semana…" />;
  if (intake.status === 'loading') return <Loading text="Cargando tu ficha…" />;
  if (intake.status === 'error') return <ErrorState message={intake.message} onRetry={intake.reload} />;

  const current = saved ?? intake.data;
  const primeraFicha = intake.data === null && saved === null;

  const onSaved = (next: PatientIntake) => {
    setSaved(next);
    if (!primeraFicha) return;
    setPreparando(true);
    void repo
      .startMyTrial()
      .catch(() => undefined)
      .then(() => navigate('/mi-plan/hoy'));
  };

  return (
    <div className="space-y-8">
      <FichaForm
        intake={current}
        profile={session.profile}
        userId={session.user.id}
        refresh={refresh}
        onSaved={onSaved}
      />
      {current ? <EstadoInicial intake={current} profile={session.profile} /> : null}
    </div>
  );
}
