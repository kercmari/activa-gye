import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { repo } from '../../data';
import { buttonClasses, Button } from '../ui/Button';
import { TextArea } from '../ui/Field';
import { errorMessage } from '../ui/States';

const MIN_MENSAJE = 10;
const MAX_MENSAJE = 1000;
const AYUDA = 'Cuéntale qué quieres lograr o el detalle de tu problema.';

interface Props {
  nutri: { id: string; full_name: string };
  /** Cierra el diálogo (Escape, Cancelar o tras enviar). */
  onDone: () => void;
  /** Texto con que empieza el mensaje (el cursor queda al final). */
  mensajeInicial?: string;
}

/** Diálogo para pedir un nutricionista con un mensaje. Al enviar, va al chat de la solicitud (`/solicitudes/:id`). */
export default function SolicitarNutricionista({ nutri, onDone, mensajeInicial = '' }: Props) {
  const navigate = useNavigate();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [mensaje, setMensaje] = useState(mensajeInicial);
  const [errorCampo, setErrorCampo] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);

  // Foco en el mensaje al abrir (cursor al final) y de vuelta al botón que abrió el diálogo al cerrar.
  useEffect(() => {
    const previo = document.activeElement as HTMLElement | null;
    const area = dialogRef.current?.querySelector<HTMLTextAreaElement>('textarea');
    area?.focus();
    if (area) area.setSelectionRange(area.value.length, area.value.length);
    return () => previo?.focus?.();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !enviando) onDone();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [enviando, onDone]);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    const texto = mensaje.trim();
    if (texto.length < MIN_MENSAJE || texto.length > MAX_MENSAJE) {
      setErrorCampo(`Escribe entre ${MIN_MENSAJE} y ${MAX_MENSAJE} caracteres.`);
      return;
    }
    setErrorCampo(null);
    setEnviando(true);
    setErrorEnvio(null);
    try {
      const id = await repo.requestNutritionist(nutri.id, texto);
      onDone();
      navigate(`/solicitudes/${id}`);
    } catch (error) {
      setErrorEnvio(errorMessage(error));
      setEnviando(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy-950/60 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-[1.75rem] bg-white p-6 shadow-2xl sm:p-8"
      >
        <h2 id={titleId} className="display text-2xl text-navy-900">Solicitar a {nutri.full_name}</h2>
        <form onSubmit={enviar} noValidate className="mt-6 space-y-5">
          <TextArea
            label="Tu mensaje"
            rows={5}
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            error={errorCampo ?? undefined}
            hint={AYUDA}
            disabled={enviando}
          />

          {errorEnvio ? (
            <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{errorEnvio}</p>
          ) : null}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={onDone} disabled={enviando} className={buttonClasses({ variant: 'secondary' })}>
              Cancelar
            </button>
            <Button type="submit" variant="primary" disabled={enviando}>
              {enviando ? 'Enviando…' : 'Enviar solicitud'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
