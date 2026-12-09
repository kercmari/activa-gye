import { useEffect, useRef, useState, type FormEvent } from 'react';
import { RefreshCw } from 'lucide-react';
import type { CareMessage } from '../../data';
import Badge from '../ui/Badge';
import CajaMensaje from '../ui/CajaMensaje';
import { etiquetaEvento, hora, quienEscribe } from './etiquetas';

export const MENSAJE_MAX = 1000;

interface Props {
  mensajes: CareMessage[];
  miId: string;
  /** Solicitud cerrada: no se escribe. */
  cerrada: boolean;
  /** Puede escribir (participante con la solicitud abierta o aceptada). */
  puedeEscribir: boolean;
  /** Envía el mensaje. Lanza si falla; el chat muestra el error. */
  onEnviar: (texto: string) => Promise<void>;
  /** Dentro de un panel de altura fija: el chat ocupa el alto disponible y solo la lista de mensajes hace scroll. */
  fluido?: boolean;
  /** Botón de actualizar (ícono) en la cabecera del chat. */
  onRecargar?: () => void;
  recargando?: boolean;
}

/** Chat de la solicitud: burbujas propias a la derecha (azul) y ajenas a la izquierda (blanco). */
export default function ChatSolicitud({ mensajes, miId, cerrada, puedeEscribir, onEnviar, fluido = false, onRecargar, recargando = false }: Props) {
  const [texto, setTexto] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const listaRef = useRef<HTMLDivElement>(null);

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
      await onEnviar(body);
      setTexto('');
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Algo salió mal. Inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section
      aria-labelledby="titulo-chat-solicitud"
      className={fluido ? 'flex min-h-[16rem] flex-1 flex-col bg-white' : 'flex flex-col rounded-[1.75rem] bg-white shadow-xl shadow-navy-900/5'}
    >
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-1.5">
        <h2 id="titulo-chat-solicitud" className="text-sm font-bold text-slate-600">Conversación</h2>
        {onRecargar ? (
          <button
            type="button"
            onClick={onRecargar}
            disabled={recargando}
            aria-label={recargando ? 'Actualizando…' : 'Actualizar'}
            title="Actualizar"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-navy-900 hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${recargando ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div
        ref={listaRef}
        role="log"
        aria-label="Mensajes de la solicitud"
        className={`${fluido ? 'min-h-0 flex-1' : 'max-h-[50vh] min-h-[12rem]'} space-y-3 overflow-y-auto bg-slate-50 px-3 py-3 md:px-4`}
      >
        {mensajes.length === 0 ? (
          <p className="py-10 text-center text-sm font-semibold text-slate-500">Todavía no hay mensajes.</p>
        ) : null}
        {mensajes.map((msg) => {
          const propio = msg.sender_id === miId;
          const evento = etiquetaEvento(msg.event);
          return (
            <div key={msg.id} className={`flex ${propio ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 shadow-sm md:max-w-[70%] ${
                  propio ? 'rounded-br-md bg-brand-blue text-white' : 'rounded-bl-md border border-slate-200 bg-white text-navy-900'
                }`}
              >
                {!propio ? (
                  <p className="mb-0.5 break-words text-xs font-extrabold text-navy-900">{quienEscribe(msg)}</p>
                ) : null}
                {evento ? (
                  <Badge tone={propio ? 'blue' : 'orange'} className="mb-1.5">{evento}</Badge>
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
      ) : puedeEscribir ? (
        <CajaMensaje value={texto} onChange={setTexto} onSubmit={enviar} enviando={enviando} maxLength={MENSAJE_MAX} error={error} />
      ) : (
        <p className="border-t border-slate-100 px-5 py-4 text-center text-sm font-semibold text-slate-600">
          Por ahora no puedes escribir en esta conversación.
        </p>
      )}
    </section>
  );
}
