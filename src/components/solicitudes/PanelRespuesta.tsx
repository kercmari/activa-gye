import { useState } from 'react';
import { Button } from '../ui/Button';
import { TextArea } from '../ui/Field';
import { errorMessage } from '../ui/States';

const MENSAJE_MIN = 3;
const MENSAJE_MAX = 1000;

interface Props {
  /** Aceptar o rechazar, con el mensaje para el paciente (3–1000). Lanza si falla. */
  onResponder: (aceptar: boolean, mensaje: string) => Promise<void>;
}

/** Solo para el nutricionista dirigido con la solicitud abierta: «Aceptar» o «Rechazar», los dos con un mensaje. */
export default function PanelRespuesta({ onResponder }: Props) {
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'aceptar' | 'rechazar' | null>(null);

  const responder = async (aceptar: boolean) => {
    const texto = mensaje.trim();
    if (texto.length < MENSAJE_MIN || texto.length > MENSAJE_MAX) {
      setError(`Escribe un mensaje de ${MENSAJE_MIN} a ${MENSAJE_MAX} caracteres.`);
      return;
    }
    setError(null);
    setBusy(aceptar ? 'aceptar' : 'rechazar');
    try {
      await onResponder(aceptar, texto);
      setMensaje('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section aria-labelledby="titulo-responder" className="rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5 md:p-6">
      <h2 id="titulo-responder" className="display text-xl text-navy-900">Responder a la solicitud</h2>
      <p className="mt-2 text-sm text-slate-600">El mensaje queda en el chat para el paciente.</p>
      <div className="mt-4 space-y-4">
        <TextArea
          label="Tu mensaje para el paciente"
          value={mensaje}
          onChange={(e) => setMensaje(e.target.value)}
          maxLength={MENSAJE_MAX}
          rows={3}
          error={error ?? undefined}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="danger" onClick={() => void responder(false)} disabled={busy !== null}>
            {busy === 'rechazar' ? 'Rechazando…' : 'Rechazar'}
          </Button>
          <Button variant="primary" onClick={() => void responder(true)} disabled={busy !== null}>
            {busy === 'aceptar' ? 'Aceptando…' : 'Aceptar'}
          </Button>
        </div>
      </div>
    </section>
  );
}
