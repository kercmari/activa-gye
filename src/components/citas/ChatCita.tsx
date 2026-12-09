import { useEffect, useRef, useState, type FormEvent } from 'react';
import { repo, type AppointmentMessage, type AppointmentSummary } from '../../data';
import Badge from '../ui/Badge';
import { Button } from '../ui/Button';
import { TextArea } from '../ui/Field';
import { errorMessage } from '../ui/States';

const MENSAJE_MAX = 1000;

function hora(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' });
}

/** Texto de la etiqueta de evento que aparece en el chat. */
function etiquetaEvento(msg: AppointmentMessage, cita: AppointmentSummary): string | null {
  switch (msg.event) {
    case 'solicitud': return 'Solicitud de cita';
    case 'aprobada': return cita.scheduled_at
      ? `Cita aprobada para el ${new Date(cita.scheduled_at).toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' })} a las ${hora(cita.scheduled_at)}`
      : 'Cita aprobada';
    case 'rechazada': return 'Cita rechazada';
    case 'cancelada': return 'Cita cancelada';
    default: return null;
  }
}

interface Props {
  cita: AppointmentSummary;
  mensajes: AppointmentMessage[];
  miId: string;
  /** Rechazada o cancelada: no se puede escribir. */
  cerrada: boolean;
  /** Vuelve a cargar la cita y el chat (botón «Actualizar», pestaña visible y tras enviar). */
  onRecargar: () => void;
  recargando: boolean;
  /** Dentro de un panel de altura fija: el chat ocupa el alto disponible y solo la lista de mensajes hace scroll. */
  fluido?: boolean;
}

/** Chat de la cita: burbujas propias a la derecha (azul) y ajenas a la izquierda (blanco). */
export default function ChatCita({ cita, mensajes, miId, cerrada, onRecargar, recargando, fluido = false }: Props) {
  const [texto, setTexto] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const listaRef = useRef<HTMLDivElement>(null);

  // Al volver a la pestaña se actualiza el chat; el listener se quita al desmontar.
  useEffect(() => {
    const alVolver = () => {
      if (document.visibilityState === 'visible') onRecargar();
    };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [onRecargar]);

  // Baja al último mensaje.
  useEffect(() => {
    const lista = listaRef.current;
    if (lista) lista.scrollTop = lista.scrollHeight;
  }, [mensajes.length]);

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = texto.trim();
    if (body.length < 1 || body.length > MENSAJE_MAX) {
      setError(`Escribe un mensaje de 1 a ${MENSAJE_MAX} caracteres.`);
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      await repo.sendAppointmentMessage(cita.id, body);
      setTexto('');
      onRecargar();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section
      aria-labelledby="titulo-chat"
      className={fluido ? 'flex min-h-[16rem] flex-1 flex-col bg-white' : 'flex flex-col rounded-[1.75rem] bg-white shadow-xl shadow-navy-900/5'}
    >
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <h2 id="titulo-chat" className="display text-xl text-navy-900">Conversación</h2>
        <Button variant="secondary" size="md" onClick={onRecargar} disabled={recargando}>
          {recargando ? 'Actualizando…' : 'Actualizar'}
        </Button>
      </div>

      <div
        ref={listaRef}
        role="log"
        aria-label="Mensajes de la cita"
        className={`${fluido ? 'min-h-0 flex-1' : 'max-h-[50vh] min-h-[12rem]'} space-y-3 overflow-y-auto bg-slate-50 px-3 py-4 md:px-5`}
      >
        {mensajes.length === 0 ? (
          <p className="py-10 text-center text-sm font-semibold text-slate-500">Todavía no hay mensajes.</p>
        ) : null}
        {mensajes.map((msg) => {
          const propio = msg.sender_id === miId;
          const evento = etiquetaEvento(msg, cita);
          return (
            <div key={msg.id} className={`flex ${propio ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 shadow-sm md:max-w-[70%] ${
                  propio ? 'rounded-br-md bg-brand-blue text-white' : 'rounded-bl-md border border-slate-200 bg-white text-navy-900'
                }`}
              >
                {evento ? (
                  <p className={`mb-1 text-xs font-extrabold uppercase tracking-wide ${propio ? 'text-white/90' : 'text-brand-orange-dark'}`}>{evento}</p>
                ) : null}
                {msg.is_auto ? (
                  <Badge tone={propio ? 'blue' : 'orange'} className="mb-1.5">Respuesta automática</Badge>
                ) : null}
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{msg.body}</p>
                <p className={`mt-1 text-right text-[11px] font-semibold ${propio ? 'text-white/80' : 'text-slate-500'}`}>
                  {hora(msg.created_at)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {cerrada ? (
        <p className="border-t border-slate-100 px-5 py-4 text-center text-sm font-bold text-slate-600">
          Esta conversación está cerrada.
        </p>
      ) : (
        <form onSubmit={enviar} noValidate className="space-y-3 border-t border-slate-100 p-4 md:p-5">
          <TextArea
            label="Escribe un mensaje"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            maxLength={MENSAJE_MAX}
            rows={2}
            error={error ?? undefined}
          />
          <div className="flex justify-end">
            <Button type="submit" variant="primary" disabled={enviando}>
              {enviando ? 'Enviando…' : 'Enviar'}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
