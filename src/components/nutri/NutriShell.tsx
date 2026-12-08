import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import { useAuth } from '../../auth/AuthContext';
import PageHeader from '../ui/PageHeader';

const ITEMS = [
  { to: '/nutri', label: 'Inicio', end: true },
  { to: '/nutri/pacientes', label: 'Mis pacientes', end: false },
  { to: '/nutri/solicitudes', label: 'Solicitudes', end: false },
  { to: '/nutri/suscripcion', label: 'Suscripción', end: false },
];

interface Props {
  /** Título de la página actual (p. ej. «Tablero»). */
  title: string;
  /** Solo las páginas de detalle (ficha de un paciente) muestran «Volver». */
  back?: string;
  children: ReactNode;
}

/**
 * Marco del panel del nutricionista: cabecera baja y el contenido. El nutricionista navega con la barra de arriba
 * (Inicio, Solicitudes, Pacientes, Citas); las pestañas de aquí solo las ve la administración (modo QA), que no tiene esos destinos.
 */
export default function NutriShell({ title, back, children }: Props) {
  const { session } = useAuth();
  const isAdmin = session?.profile.role === 'admin';

  return (
    <section className="bg-surface">
      <PageHeader eyebrow="Panel del nutricionista" title={title} back={back} compacto />
      <div className="mx-auto max-w-6xl px-4 py-6 md:py-8">
        {isAdmin ? (
          <nav aria-label="Panel del nutricionista" className="mb-6">
            <ul className="flex flex-wrap gap-2">
              {ITEMS.map((item) => (
                <li key={item.to} className="shrink-0">
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `block rounded-xl px-4 py-2.5 text-sm font-extrabold transition-colors ${
                        isActive ? 'bg-navy-900 text-white' : 'bg-white text-navy-900 hover:bg-slate-100'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
        {children}
      </div>
    </section>
  );
}
