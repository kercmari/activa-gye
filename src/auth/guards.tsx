/** Protecciones de rutas. Sin sesión → /ingresar?volver=<ruta>. Sin rol → /sin-acceso. */
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './AuthContext';
import { useCargandoFases } from './cargaFases';
import type { Role } from '../data';
import { usePanelProfesional } from './usePanelProfesional';

function Waiting() {
  return <div className="mx-auto max-w-6xl px-4 py-24 text-center text-slate-500" role="status">Cargando…</div>;
}

export function RequireAuth() {
  const { session, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Waiting />;
  if (!session) return <Navigate to={`/ingresar?volver=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  return <Outlet />;
}

export function RequireGuest() {
  const { session, loading } = useAuth();
  const panel = usePanelProfesional();
  const cargandoFases = useCargandoFases();
  if (loading) return <Waiting />;
  // Con sesión: nutricionista y psicólogo van a su panel (esperando las fases); paciente y admin, a su perfil.
  if (session && panel && cargandoFases) return <Waiting />;
  if (session) return <Navigate to={panel ?? '/perfil'} replace />;
  return <Outlet />;
}

export function RequireRole({ roles }: { roles: Role[] }) {
  const { session, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Waiting />;
  if (!session) return <Navigate to={`/ingresar?volver=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  if (!roles.includes(session.profile.role)) return <Navigate to="/sin-acceso" replace />;
  return <Outlet />;
}

/** Pantallas de paciente (Mi plan, Mensajes): nutricionista y psicólogo van a su panel. Admin entra (modo QA). */
export function RequirePaciente() {
  const panel = usePanelProfesional();
  // Mientras cargan las fases, phase2/phase3 valen false: esperar evita mandar al profesional a /perfil por error.
  const cargandoFases = useCargandoFases();
  if (panel && cargandoFases) return <Waiting />;
  if (panel) return <Navigate to={panel} replace />;
  return <Outlet />;
}
