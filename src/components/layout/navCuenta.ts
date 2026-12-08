/** Destinos directos de cada rol con sesión: los usan la barra superior (escritorio) y la barra inferior (celular). */
import { CalendarDays, House, Inbox, LayoutDashboard, MessageCircle, Stethoscope, User, Users, type LucideIcon } from 'lucide-react';
import type { Role } from '../../data';

export type Contador = 'solicitudes' | 'pendientes';

export interface Destino {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Marca activo solo con la ruta exacta (p. ej. /admin no se marca en /admin/usuarios). */
  end?: boolean;
  /** Número al lado: avisos sin leer del paciente o citas pendientes del profesional. */
  contador?: Contador;
}

const PERFIL: Destino = { to: '/perfil', label: 'Perfil', icon: User, end: true };

/** Destinos según el rol y las fases encendidas. */
export function destinosDe(role: Role | undefined, phase2: boolean, phase3: boolean): Destino[] {
  switch (role) {
    case 'usuario':
      return [
        { to: '/mi-plan/hoy', label: 'Hoy', icon: House },
        { to: '/mi-plan/agenda', label: 'Agenda', icon: CalendarDays },
        ...(phase2 ? [{ to: '/solicitudes', label: 'Mensajes', icon: MessageCircle, contador: 'solicitudes' as const }] : []),
        PERFIL,
      ];
    case 'nutricionista':
      return phase2
        ? [
            { to: '/nutri', label: 'Inicio', icon: House, end: true },
            { to: '/nutri/solicitudes', label: 'Solicitudes', icon: Inbox },
            { to: '/nutri/pacientes', label: 'Pacientes', icon: Users },
            { to: '/nutri/citas', label: 'Citas', icon: CalendarDays, contador: 'pendientes' },
            PERFIL,
          ]
        : [PERFIL];
    case 'psicologo':
      return phase3 ? [{ to: '/psico', label: 'Citas', icon: Stethoscope, contador: 'pendientes' }, PERFIL] : [PERFIL];
    case 'admin':
      return [
        { to: '/admin', label: 'Administración', icon: LayoutDashboard, end: true },
        ...(phase2 ? [{ to: '/admin/solicitudes', label: 'Solicitudes', icon: Inbox }] : []),
        { to: '/admin/usuarios', label: 'Usuarios', icon: Users },
      ];
    default:
      return [];
  }
}

/** true para nutricionista y psicólogo: no ven pantallas de paciente (Mi plan, Mensajes, semana gratis). */
export function esProfesional(role: Role | undefined): boolean {
  return role === 'nutricionista' || role === 'psicologo';
}

/** Primera pantalla del panel de cada rol (el «Ir a mi panel» de los profesionales). */
export function inicioDe(role: Role | undefined, phase2: boolean, phase3: boolean): string {
  switch (role) {
    case 'nutricionista':
      return phase2 ? '/nutri/solicitudes' : '/perfil';
    case 'psicologo':
      return phase3 ? '/psico' : '/perfil';
    case 'admin':
      return '/admin';
    default:
      return '/mi-plan/hoy';
  }
}

/** Rutas con su propia barra inferior (Mi plan): ahí no se muestra la de la cuenta. */
export function tieneBarraPropia(pathname: string): boolean {
  return pathname === '/mi-plan' || pathname.startsWith('/mi-plan/');
}

/** La barra inferior aparece con al menos 2 destinos y fuera de las rutas con barra propia. */
export function muestraBarraCuenta(destinos: Destino[], pathname: string): boolean {
  return destinos.length >= 2 && !tieneBarraPropia(pathname);
}
