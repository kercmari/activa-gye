import { ChevronDown, LogOut, Menu, User, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../../auth/AuthContext';
import { usePhase } from '../../auth/SettingsContext';
import { repo, type Session } from '../../data';
import { LinkButton } from '../ui/Button';
import Avatar from '../profile/Avatar';
import NotificationBell from '../NotificationBell';
import { useCitasPendientes } from '../citas/useCitasPendientes';
import { useAvisosSolicitudes } from '../solicitudes/useAvisosSolicitudes';

export const NAV_ITEMS = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/deportes', label: 'Deportes' },
  { to: '/conocenos', label: 'Conócenos' },
  { to: '/contacto', label: 'Contacto' },
] as const;

function canSeePanel(session: Session | null): boolean {
  const role = session?.profile.role;
  return role === 'nutricionista' || role === 'admin';
}

/** Número de solicitudes pendientes junto al enlace de citas. */
function Contador({ n, etiqueta }: { n: number; etiqueta: string }) {
  if (n <= 0) return null;
  return (
    <span aria-label={`${n} ${etiqueta}`} className="ml-auto rounded-full bg-brand-orange px-2 py-0.5 text-xs font-extrabold text-white">
      {n}
    </span>
  );
}

/** Enlaces de la cuenta con sesión (se usan en el menú de escritorio y en el móvil). */
function AccountLinks({ session, phase2, phase3, pendientes, solicitudes, onSignOut, onNavigate }: { session: Session; phase2: boolean; phase3: boolean; pendientes: number; solicitudes: number; onSignOut: () => void; onNavigate?: () => void }) {
  const itemClass = 'block rounded-xl px-3 py-2.5 text-sm font-semibold text-navy-900 hover:bg-slate-100';
  const esPsicologo = session.profile.role === 'psicologo';
  return (
    <>
      <Link to="/perfil" className={itemClass} onClick={onNavigate}>Mi perfil</Link>
      {esPsicologo && phase3 ? (
        <Link to="/psico" className={`${itemClass} flex items-center gap-2`} onClick={onNavigate}>
          Mis citas
          <Contador n={pendientes} etiqueta="solicitudes pendientes" />
        </Link>
      ) : null}
      {session.profile.role === 'usuario' ? (
        <Link to="/mi-plan" className={itemClass} onClick={onNavigate}>Mi plan</Link>
      ) : null}
      {session.profile.role === 'usuario' && phase2 ? (
        <Link to="/solicitudes" className={`${itemClass} flex items-center gap-2`} onClick={onNavigate}>
          Solicitudes
          <Contador n={solicitudes} etiqueta="avisos sin leer" />
        </Link>
      ) : null}
      {/* Nutricionista y administración: sus solicitudes de pacientes, a un clic (antes solo dentro de su panel). */}
      {phase2 && (session.profile.role === 'nutricionista' || session.profile.role === 'admin') ? (
        <Link
          to={session.profile.role === 'admin' ? '/admin/solicitudes' : '/nutri/solicitudes'}
          className={itemClass}
          onClick={onNavigate}
        >
          Solicitudes
        </Link>
      ) : null}
      {phase2 ? (
        <>
          {/* «Mi panel» es del paciente (y la administración); el psicólogo y el nutricionista tienen el suyo. */}
          {session.profile.role !== 'psicologo' && session.profile.role !== 'nutricionista' ? (
            <Link to="/mi-panel" className={itemClass} onClick={onNavigate}>Mi panel</Link>
          ) : null}
          <Link to="/notificaciones" className={itemClass} onClick={onNavigate}>Notificaciones</Link>
        </>
      ) : null}
      {phase2 && canSeePanel(session) ? (
        <Link to="/nutri" className={itemClass} onClick={onNavigate}>Panel nutricionista</Link>
      ) : null}
      {phase2 && canSeePanel(session) ? (
        <Link to="/nutri/citas" className={`${itemClass} flex items-center gap-2`} onClick={onNavigate}>
          Citas
          <Contador n={pendientes} etiqueta="solicitudes pendientes" />
        </Link>
      ) : null}
      {session.profile.role === 'admin' ? (
        <Link to="/admin" className={itemClass} onClick={onNavigate}>Administración</Link>
      ) : null}
      <button type="button" onClick={onSignOut} className={`${itemClass} flex w-full items-center gap-2 text-left`}>
        <LogOut className="h-4 w-4" aria-hidden="true" />
        Salir
      </button>
    </>
  );
}

export function Header() {
  const { session, refresh } = useAuth();
  const phase2 = usePhase(2);
  const phase3 = usePhase(3);
  const navigate = useNavigate();
  const location = useLocation();
  const role = session?.profile.role;
  // Contador de solicitudes: solo el psicólogo (fase 3) y el nutricionista (fase 2) tienen citas.
  const pendientes = useCitasPendientes(
    Boolean(session) && ((role === 'psicologo' && phase3) || (role === 'nutricionista' && phase2)),
    location.pathname,
  );
  // Avisos sin leer de solicitudes y citas: solo el paciente con la fase 2 tiene el menú «Solicitudes».
  const solicitudes = useAvisosSolicitudes(Boolean(session) && role === 'usuario' && phase2, location.pathname);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  // Al cambiar de página se cierran los menús.
  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [location.pathname]);

  // Escape y clic fuera cierran el menú de cuenta.
  useEffect(() => {
    if (!accountOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setAccountOpen(false); };
    const onClick = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setAccountOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [accountOpen]);

  // Escape también cierra el menú móvil.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const signOut = async () => {
    setAccountOpen(false);
    setMenuOpen(false);
    try {
      await repo.signOut();
    } catch {
      // Si falla, se refresca la sesión real y se va al inicio igual.
    }
    await refresh();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `border-b-2 pb-1 font-semibold transition-colors ${isActive ? 'border-brand-orange text-white' : 'border-transparent text-slate-300 hover:text-white'}`;

  return (
    <header className="sticky top-0 z-40 bg-navy-900 text-white shadow-lg shadow-navy-900/10">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-4">
        <Link to="/" className="flex shrink-0 items-center gap-2 sm:gap-3" aria-label="VITGO, ir al inicio">
          <img src="/img/logo.png" alt="" className="h-11 w-auto shrink-0" />
          <span className="whitespace-nowrap text-lg font-extrabold italic tracking-tight sm:text-xl">
            VIT<span className="text-brand-orange">GO</span>
          </span>
        </Link>

        <nav aria-label="Principal" className="hidden min-w-0 items-center gap-3 whitespace-nowrap text-sm lg:flex xl:gap-5">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={'end' in item ? item.end : false} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <LinkButton to="/deportes" variant="primary" size="md" className="!hidden xl:!inline-flex">
            Explorar actividades <span aria-hidden="true">→</span>
          </LinkButton>

          {session && phase2 ? <NotificationBell /> : null}

          {session ? (
            <div ref={accountRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={accountOpen}
                aria-label={`Menú de cuenta de ${session.profile.full_name}`}
                onClick={() => setAccountOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-full bg-white/10 py-1 pl-1 pr-2 transition-colors hover:bg-white/20"
              >
                <Avatar path={session.profile.avatar_path} name={session.profile.full_name} size="sm" />
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </button>
              <div
                role="menu"
                hidden={!accountOpen}
                className="absolute right-0 mt-2 w-60 rounded-2xl bg-white p-2 text-navy-900 shadow-xl"
              >
                <AccountLinks session={session} phase2={phase2} phase3={phase3} pendientes={pendientes} solicitudes={solicitudes} onSignOut={signOut} />
              </div>
            </div>
          ) : (
            <Link
              to="/ingresar"
              className="hidden items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-white hover:bg-white/10 sm:inline-flex"
            >
              <User className="h-4 w-4" aria-hidden="true" />
              Ingresar
            </Link>
          )}

          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-xl hover:bg-white/10 lg:hidden"
            aria-label="Abrir menú"
            aria-expanded={menuOpen}
            aria-controls="menu-movil"
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div id="menu-movil" className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain border-t border-white/10 bg-navy-900 px-4 pb-6 pt-3 lg:hidden">
          <nav aria-label="Menú móvil" className="flex flex-col">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={'end' in item ? item.end : false}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-3 font-semibold ${isActive ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5'}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-4 border-t border-white/10 pt-4">
            {session ? (
              <div className="rounded-2xl bg-white p-2 text-navy-900">
                <AccountLinks session={session} phase2={phase2} phase3={phase3} pendientes={pendientes} solicitudes={solicitudes} onSignOut={signOut} onNavigate={() => setMenuOpen(false)} />
              </div>
            ) : (
              <Link to="/ingresar" className="flex items-center gap-2 rounded-xl px-3 py-3 font-bold text-white hover:bg-white/10">
                <User className="h-4 w-4" aria-hidden="true" />
                Ingresar
              </Link>
            )}
          </div>
          <LinkButton to="/deportes" variant="primary" className="mt-4 w-full">
            Explorar actividades <span aria-hidden="true">→</span>
          </LinkButton>
        </div>
      ) : null}
    </header>
  );
}

export default Header;
