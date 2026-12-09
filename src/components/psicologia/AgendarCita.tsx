import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { AppError, repo, type CitaFranja, type CitaModo, type CitaTipo } from '../../data';
import { addDays } from '../../lib/dates';
import { todayGuayaquil } from '../plan/fechasPlan';
import { Button, buttonClasses } from '../ui/Button';
import { SelectField, TextArea } from '../ui/Field';
import CalendarioCita from './CalendarioCita';
import { ErrorState, errorMessage } from '../ui/States';
import { useAsync } from '../profile/useAsync';
import { useAuth } from '../../auth/AuthContext';

interface Props {
  profesional: { id: string; full_name: string };
  tipo: CitaTipo;
  /** Cierra el diálogo (Escape, Cancelar o tras enviar). */
  onDone: () => void;
}

const MIN_MENSAJE = 3;
const MAX_MENSAJE = 1000;
const DIAS_MAX = 60;

/** Diálogo para pedir una cita. Al enviar, va al chat de la cita (`/citas/:id`). */
export default function AgendarCita({ profesional, tipo, onDone }: Props) {
  const navigate = useNavigate();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  // Hoy en Guayaquil; la cita se pide desde mañana y hasta dentro de 60 días.
  const hoy = todayGuayaquil();
  const minFecha = addDays(hoy, 1);
  const maxFecha = addDays(hoy, DIAS_MAX);

  const [fecha, setFecha] = useState('');
  const [franja, setFranja] = useState<CitaFranja>('manana');
  const [modo, setModo] = useState<CitaModo>('online');
  const [mensaje, setMensaje] = useState('');
  const [errores, setErrores] = useState<{ fecha?: string; mensaje?: string }>({});
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  // Saldo de consultas del mes; SIN_CONSULTAS del servidor lo deja en 0 aunque el saldo cargado fuera mayor.
  const { session } = useAuth();
  // La administración pide citas sin plan y sin gastar consultas (migración 35).
  const esAdmin = session?.profile.role === 'admin';
  const saldo = useAsync(async () => (esAdmin ? null : repo.getMyConsultBalance()), [esAdmin]);
  const [sinConsultas, setSinConsultas] = useState(false);
  const consultasLeft = saldo.status === 'ok' && saldo.data ? saldo.data.left : 0;
  const sinPlan = !esAdmin && saldo.status === 'ok' && saldo.data === null;
  const puedePedir = esAdmin ? saldo.status === 'ok' : saldo.status === 'ok' && !sinPlan && !sinConsultas && consultasLeft > 0;

  // Foco dentro del diálogo al abrir y de vuelta al botón que lo abrió al cerrar.
  useEffect(() => {
    const previo = document.activeElement as HTMLElement | null;
    dialogRef.current?.querySelector<HTMLElement>('button[data-date]:not([disabled])')?.focus();
    return () => previo?.focus?.();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !enviando) onDone();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [enviando, onDone]);

  function validar(): boolean {
    const nuevos: { fecha?: string; mensaje?: string } = {};
    if (!fecha || fecha < minFecha || fecha > maxFecha) {
      nuevos.fecha = 'Elige un día desde mañana y hasta dentro de 60 días.';
    }
    const largo = mensaje.trim().length;
    if (largo < MIN_MENSAJE || largo > MAX_MENSAJE) {
      nuevos.mensaje = `Escribe entre ${MIN_MENSAJE} y ${MAX_MENSAJE} caracteres.`;
    }
    setErrores(nuevos);
    return !nuevos.fecha && !nuevos.mensaje;
  }

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando || !puedePedir || !validar()) return;
    setEnviando(true);
    setErrorEnvio(null);
    try {
      const cita = await repo.requestAppointment({
        professionalId: profesional.id,
        kind: tipo,
        date: fecha,
        slot: franja,
        mode: modo,
        message: mensaje.trim(),
      });
      onDone();
      navigate(`/citas/${cita.id}`);
    } catch (error) {
      if (error instanceof AppError && error.code === 'SIN_CONSULTAS') setSinConsultas(true);
      setErrorEnvio(error instanceof AppError && error.code === 'SIN_CONSULTAS' ? null : errorMessage(error));
      setEnviando(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy-950/60 p-4 sm:items-center">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl sm:p-6"
      >
        <h2 id={titleId} className="display text-xl text-navy-900">Pedir cita con {profesional.full_name}</h2>
        <form onSubmit={enviar} noValidate className="mt-4 space-y-3">
          {saldo.status === 'loading' ? <p role="status" className="text-sm font-bold text-slate-600">Cargando tus consultas…</p> : null}
          {saldo.status === 'error' ? <ErrorState message={saldo.message} onRetry={saldo.reload} /> : null}
          {esAdmin && saldo.status === 'ok' ? (
            <p className="rounded-xl bg-brand-blue/10 px-3 py-2 text-sm font-bold text-navy-900">Administración: sin plan y sin gastar consultas</p>
          ) : null}
          {!esAdmin && saldo.status === 'ok' && !sinPlan && !sinConsultas && consultasLeft > 0 ? (
            <p className="rounded-xl bg-brand-blue/10 px-3 py-2 text-sm font-bold text-navy-900">
              {`Te quedan ${consultasLeft} ${consultasLeft === 1 ? 'consulta' : 'consultas'} este mes`}
            </p>
          ) : null}
          {!esAdmin && saldo.status === 'ok' && (sinPlan || sinConsultas || consultasLeft === 0) ? (
            <div role="status" className="space-y-3 rounded-2xl bg-slate-100 px-4 py-3">
              <p className="text-sm font-bold text-navy-900">
                {sinPlan ? 'Necesitas un plan activo para pedir una cita.' : 'Ya usaste las consultas de tu plan este mes.'}
              </p>
              <Link to="/mi-plan/suscripcion" onClick={onDone} className="text-sm font-bold text-brand-blue underline">Ver planes</Link>
            </div>
          ) : null}
          <CalendarioCita
            value={fecha}
            min={minFecha}
            max={maxFecha}
            onChange={setFecha}
            error={errores.fecha}
            disabled={enviando}
          />
          <div className="grid grid-cols-2 gap-3">
          <SelectField label="Horario" value={franja} onChange={(e) => setFranja(e.target.value as CitaFranja)} disabled={enviando}>
            <option value="manana">Mañana (8–12)</option>
            <option value="tarde">Tarde (14–18)</option>
          </SelectField>
          <SelectField label="Modalidad" value={modo} onChange={(e) => setModo(e.target.value as CitaModo)} disabled={enviando}>
            <option value="online">En línea</option>
            <option value="presencial">Presencial</option>
          </SelectField>
          </div>
          <TextArea
            label="Mensaje"
            rows={2}
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            error={errores.mensaje}
            hint="Cuéntale brevemente el motivo"
            disabled={enviando}
          />

          {errorEnvio ? (
            <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{errorEnvio}</p>
          ) : null}

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={onDone} disabled={enviando} className={buttonClasses({ variant: 'secondary' })}>
              Cancelar
            </button>
            <Button type="submit" variant="primary" disabled={enviando || !puedePedir}>
              {enviando ? 'Enviando…' : 'Enviar solicitud'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
