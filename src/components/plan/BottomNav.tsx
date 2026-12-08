import { CalendarDays, ClipboardList, HeartPulse, House, Wallet, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { usePhase } from '../../auth/SettingsContext';

export type PlanTab = 'hoy' | 'agenda' | 'progreso' | 'ficha' | 'pagos';

interface TabDef {
  key: PlanTab;
  label: string;
  to: string;
  icon: LucideIcon;
  /** Fase que debe estar encendida para mostrar la pestaña (null = siempre). */
  phase: 2 | null;
}

/** El espacio del paciente: todo en Mi plan (revisión UX 2026-12-07, fase C). */
const TABS: readonly TabDef[] = [
  { key: 'hoy', label: 'Hoy', to: '/mi-plan/hoy', icon: House, phase: null },
  { key: 'agenda', label: 'Agenda', to: '/mi-plan/agenda', icon: CalendarDays, phase: null },
  { key: 'progreso', label: 'Progreso', to: '/mi-plan/progreso', icon: HeartPulse, phase: null },
  { key: 'ficha', label: 'Mi ficha', to: '/mi-plan/ficha', icon: ClipboardList, phase: null },
  { key: 'pagos', label: 'Plan y pagos', to: '/mi-plan/suscripcion', icon: Wallet, phase: 2 },
];

export interface BottomNavProps {
  active: PlanTab | null;
}

/** Barra inferior fija en celular (hasta 5 pestañas a 360 px); en pantallas ≥ 768 px queda como pestañas bajo el encabezado. */
export function BottomNav({ active }: BottomNavProps) {
  const fase2 = usePhase(2);
  const tabs = TABS.filter((t) => t.phase === null || fase2);
  return (
    <nav
      aria-label="Secciones de Mi plan"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white shadow-xl shadow-navy-900/10 md:static md:border-b md:border-t-0 md:shadow-none"
    >
      <ul
        className="mx-auto grid max-w-6xl gap-0.5 px-1 py-1.5 md:flex md:gap-2 md:px-4 md:py-2"
        style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.key === active;
          return (
            <li key={tab.key} className="flex min-w-0">
              <Link
                to={tab.to}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1 text-center text-[11px] font-bold leading-tight transition-colors md:flex-row md:px-4 md:py-3 md:text-sm ${
                  isActive ? 'bg-brand-orange/10 text-brand-orange' : 'text-slate-500 hover:bg-slate-100 hover:text-navy-900'
                }`}
              >
                <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
                <span>{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default BottomNav;
