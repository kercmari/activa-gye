import { useLocation } from 'react-router';
import { useAuth } from '../../auth/AuthContext';
import { usePhase } from '../../auth/SettingsContext';
import { destinosDe, muestraBarraCuenta, type Destino } from './navCuenta';

/** Destinos del rol con sesión y si la barra inferior del celular se muestra en esta ruta. */
export function useDestinos(): { destinos: Destino[]; barra: boolean } {
  const { session } = useAuth();
  const phase2 = usePhase(2);
  const phase3 = usePhase(3);
  const { pathname } = useLocation();
  const destinos = session ? destinosDe(session.profile.role, phase2, phase3) : [];
  return { destinos, barra: muestraBarraCuenta(destinos, pathname) };
}
