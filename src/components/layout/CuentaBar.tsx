/** Barra inferior fija del celular con los destinos del rol (en pantallas grandes van en la barra superior). */
import { NavLink } from 'react-router';
import type { Contador, Destino } from './navCuenta';

interface Props {
  destinos: Destino[];
  contadores: Record<Contador, number>;
}

export default function CuentaBar({ destinos, contadores }: Props) {
  return (
    <nav
      aria-label="Navegación de la cuenta"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-xl shadow-navy-900/10 lg:hidden"
    >
      <ul className="mx-auto flex max-w-xl px-1 py-1">
        {destinos.map((d) => {
          const Icon = d.icon;
          const n = d.contador ? contadores[d.contador] : 0;
          return (
            <li key={d.to} className="flex min-w-0 flex-1">
              <NavLink
                to={d.to}
                end={d.end}
                className={({ isActive }) =>
                  `relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1 text-xs font-bold transition-colors ${
                    isActive ? 'bg-brand-orange/10 text-brand-orange' : 'text-slate-500 hover:bg-slate-100 hover:text-navy-900'
                  }`
                }
              >
                <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
                <span className="max-w-full truncate">{d.label}</span>
                {n > 0 ? (
                  <span
                    aria-label={`${n} ${d.contador === 'solicitudes' ? 'avisos sin leer' : 'solicitudes pendientes'}`}
                    className="absolute right-[calc(50%-1.6rem)] top-1 rounded-full bg-brand-orange px-1.5 text-[0.65rem] font-extrabold leading-4 text-white"
                  >
                    {n}
                  </span>
                ) : null}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
