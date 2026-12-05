import { useState, type FormEvent } from 'react';
import { repo, type AppointmentSummary } from '../../data';
import { Button, buttonClasses } from '../ui/Button';
import { TextArea, TextField } from '../ui/Field';
import { errorMessage } from '../ui/States';

const MENSAJE_MIN = 3;
const MENSAJE_MAX = 1000;

/** Hora por defecto según la franja pedida: 9:00 en la mañana, 15:00 en la tarde. */
function horaPorDefecto(slot: AppointmentSummary['slot']): string {
  return slot === 'manana' ? '09:00' : '15:00';
}

interface Props {
  cita: AppointmentSummary;
  /** Se llama tras aprobar o rechazar, para recargar la cita y el chat. */
  onChanged: () => void;
}

/** Panel del profesional con la cita pendiente: «Aprobar» (fecha y hora + mensaje) o «Rechazar» (mensaje). */
export default function PanelResponder({ cita, onChanged }: Props) {
  const [modo, setModo] = useState<'aprobar' | 'rechazar' | null>(null);
  const [fecha, setFecha] = useState(cita.preferred_date);
  const [hora, setHora] = useState(horaPorDefecto(cita.slot));
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const cerrar = () => {
    setModo(null);
    setMensaje('');
    setError(null);
  };

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!modo) return;
    const texto = mensaje.trim();
    if (texto.length < MENSAJE_MIN || texto.length > MENSAJE_MAX) {
      setError(`Escribe un mensaje de ${MENSAJE_MIN} a ${MENSAJE_MAX} caracteres.`);
      return;
    }
    let at: string | null = null;
    if (modo === 'aprobar') {
      if (!fecha || !hora) {
        setError('Elige la fecha y la hora de la cita.');
        return;
      }
      const inicio = new Date(`${fecha}T${hora}:00`);
      if (Number.isNaN(inicio.getTime()) || inicio.getTime() <= Date.now()) {
        setError('La fecha y la hora deben ser futuras.');
        return;
      }
      at = inicio.toISOString();
    }
    setBusy(true);
    setError(null);
    try {
      await repo.respondAppointment(cita.id, modo === 'aprobar', texto, at);
      cerrar();
      onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (cita.my_role !== 'profesional' || cita.status !== 'pendiente') return null;

  return (
    <section aria-labelledby="titulo-solicitud" className="rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5 md:p-6">
      <h2 id="titulo-solicitud" className="display text-xl text-navy-900">Solicitud de cita</h2>
      <p className="mt-2 text-sm text-slate-600">Revisa la solicitud y responde con un mensaje para tu paciente.</p>

      {modo === null ? (
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Button variant="primary" onClick={() => setModo('aprobar')}>Aprobar</Button>
          <Button variant="secondary" onClick={() => setModo('rechazar')}>Rechazar</Button>
        </div>
      ) : (
        <form onSubmit={enviar} noValidate className="mt-5 space-y-4" aria-label={modo === 'aprobar' ? 'Aprobar cita' : 'Rechazar cita'}>
          {modo === 'aprobar' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
              <TextField label="Hora" type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
            </div>
          ) : null}
          <TextArea
            label={modo === 'aprobar' ? 'Mensaje para tu paciente (enlace o dirección)' : 'Motivo o mensaje para tu paciente'}
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            maxLength={MENSAJE_MAX}
            rows={3}
          />
          {error ? (
            <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>
          ) : null}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={cerrar} disabled={busy} className={buttonClasses({ variant: 'secondary' })}>
              Volver
            </button>
            <Button type="submit" variant={modo === 'aprobar' ? 'primary' : 'danger'} disabled={busy}>
              {busy ? 'Enviando…' : modo === 'aprobar' ? 'Confirmar aprobación' : 'Confirmar rechazo'}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
