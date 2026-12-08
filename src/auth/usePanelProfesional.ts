import { useAuth } from './AuthContext';
import { usePhase } from './SettingsContext';
import { esProfesional, inicioDe } from '../components/layout/navCuenta';

/** Ruta del panel si quien entra es nutricionista o psicólogo; null para pacientes, admin y visitantes. */
export function usePanelProfesional(): string | null {
  const { session } = useAuth();
  const phase2 = usePhase(2);
  const phase3 = usePhase(3);
  const role = session?.profile.role;
  return esProfesional(role) ? inicioDe(role, phase2, phase3) : null;
}
