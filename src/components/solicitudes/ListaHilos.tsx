import { Link } from 'react-router';
import type { MyThread } from '../../data';
import Badge from '../ui/Badge';
import { estadoHilo, horaRelativa, rolProfesional } from './etiquetas';

interface Props {
  hilos: MyThread[];
}

/**
 * Bandeja estilo Messenger: una tarjeta blanca con filas separadas por líneas finas.
 * Cada fila es un enlace al chat: avatar con iniciales, nombre, rol, vista previa y hora relativa.
 */
export default function ListaHilos({ hilos }: Props) {
  return (
    <ul aria-label="Tus solicitudes" className="divide-y divide-slate-100 overflow-hidden rounded-[1.5rem] bg-white shadow-xl shadow-navy-900/5">
      {hilos.map((hilo) => {
        const estado = estadoHilo(hilo);
        const nombre = hilo.professional_name;
        const inicial = nombre.trim().charAt(0).toUpperCase() || '?';
        const psicologo = hilo.professional_role === 'psicologo';
        return (
          <li key={`${hilo.type}-${hilo.id}`}>
            <Link
              to={hilo.link}
              aria-label={`Abrir chat con ${nombre}`}
              className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50 md:px-5"
            >
              <span
                aria-hidden="true"
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-extrabold text-white ${psicologo ? 'bg-brand-orange' : 'bg-brand-blue'}`}
              >
                {inicial}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="min-w-0 truncate font-extrabold text-navy-900">{nombre}</p>
                  <time dateTime={hilo.last_at} className="shrink-0 text-xs font-semibold text-slate-500">{horaRelativa(hilo.last_at)}</time>
                </div>
                <p className="mt-0.5 truncate text-sm text-slate-600">{hilo.last_message ?? 'Sin mensajes todavía'}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-500">{rolProfesional(hilo)}</span>
                  <Badge tone={estado.tone}>{estado.label}</Badge>
                </div>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
