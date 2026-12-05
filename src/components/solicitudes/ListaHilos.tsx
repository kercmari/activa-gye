import { Link } from 'react-router';
import { ChevronRight } from 'lucide-react';
import type { MyThread } from '../../data';
import Badge from '../ui/Badge';
import { estadoHilo, fechaCorta, tipoHilo } from './etiquetas';

interface Props {
  hilos: MyThread[];
}

/** Bandeja: un renglón por solicitud o cita, con el profesional, el tipo, el estado, el último mensaje y la fecha. */
export default function ListaHilos({ hilos }: Props) {
  return (
    <ul aria-label="Tus solicitudes" className="space-y-3">
      {hilos.map((hilo) => {
        const estado = estadoHilo(hilo);
        const inicial = hilo.professional_name.trim().charAt(0).toUpperCase() || '?';
        return (
          <li key={`${hilo.type}-${hilo.id}`}>
            <Link
              to={hilo.link}
              className="flex items-center gap-4 rounded-[1.5rem] bg-white p-4 shadow-xl shadow-navy-900/5 transition-colors hover:bg-slate-50 md:p-5"
            >
              <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-blue text-lg font-extrabold text-white">
                {inicial}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="break-words font-extrabold text-navy-900">{hilo.professional_name}</p>
                  <Badge tone={estado.tone}>{estado.label}</Badge>
                </div>
                <p className="mt-0.5 text-xs font-bold uppercase tracking-wide text-slate-500">{tipoHilo(hilo)}</p>
                <p className="mt-1.5 truncate text-sm text-slate-600">{hilo.last_message ?? 'Sin mensajes todavía'}</p>
                <p className="mt-1 text-xs font-semibold text-slate-500">{fechaCorta(hilo.last_at)}</p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="sr-only">Abrir</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
