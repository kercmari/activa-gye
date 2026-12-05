import { repo, type CareRequest } from '../../data';
import { useAsync } from '../profile/useAsync';
import { LinkButton } from '../ui/Button';
import { ErrorState, Loading } from '../ui/States';

interface Props {
  /** Solicitud abierta dirigida a un nutricionista (nutritionist_id no nulo). */
  solicitud: CareRequest;
}

/** Estado «solicitud abierta»: a quién se envió, con el enlace al chat. */
export default function SolicitudAbierta({ solicitud }: Props) {
  const lista = useAsync(() => repo.listNutritionists(), [solicitud.id]);

  if (lista.status === 'loading') return <Loading text="Cargando tu solicitud…" />;
  if (lista.status === 'error') return <ErrorState message={lista.message} onRetry={lista.reload} />;

  const nombre = lista.data.find((n) => n.id === solicitud.nutritionist_id)?.full_name ?? 'tu nutricionista';

  return (
    <section aria-label="Solicitud enviada" className="flex flex-wrap items-center justify-between gap-4 rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
      <p className="font-extrabold text-navy-900">Solicitud enviada a {nombre} · Esperando respuesta</p>
      <LinkButton to={`/solicitudes/${solicitud.id}`} variant="primary">Abrir chat</LinkButton>
    </section>
  );
}
