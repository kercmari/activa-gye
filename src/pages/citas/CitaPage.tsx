import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { useAuth } from '../../auth/AuthContext';
import PhaseGate from '../../components/PhaseGate';
import ConfirmDialog from '../../components/profile/ConfirmDialog';
import ChatCita from '../../components/citas/ChatCita';
import EncabezadoCita from '../../components/citas/EncabezadoCita';
import PanelResponder from '../../components/citas/PanelResponder';
import PageHeader from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { TextArea } from '../../components/ui/Field';
import { EmptyState, ErrorState, Loading, errorMessage } from '../../components/ui/States';
import { repo, type AppointmentMessage, type AppointmentSummary } from '../../data';

const MOTIVO_MIN = 3;
const MOTIVO_MAX = 1000;

/** Código del error (AppError) o cadena vacía. */
function codigoDe(error: unknown): string {
  return typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : '';
}

interface Datos {
  cita: AppointmentSummary;
  mensajes: AppointmentMessage[];
}

/** Página de una cita (`/citas/:id`): la ven solo el paciente y el profesional. */
export default function CitaPage() {
  const { id = '' } = useParams();
  return <ContenidoCita id={id} />;
}

interface ContenidoProps {
  id: string;
  /** Dentro del panel de «Mensajes»: sin cabecera de página ni «Volver», con alto fijo y scroll propio. */
  embebido?: boolean;
}

/** Cita completa: cabecera de página (salvo embebida), datos, respuesta, chat y cancelación. */
export function ContenidoCita({ id, embebido = false }: ContenidoProps) {
  const { session, loading: cargandoSesion } = useAuth();
  const miId = session?.user.id ?? '';

  const [datos, setDatos] = useState<Datos | null>(null);
  const [estado, setEstado] = useState<'cargando' | 'ok' | 'error' | 'sin-acceso'>('cargando');
  const [mensajeError, setMensajeError] = useState('');
  const [recargando, setRecargando] = useState(false);
  const [errorRefresco, setErrorRefresco] = useState<string | null>(null);
  const seqRef = useRef(0);
  const hayDatosRef = useRef(false);

  // Carga la cita y el chat. Descarta respuestas viejas si se pide de nuevo antes de terminar.
  const refrescar = useCallback(async () => {
    const seq = ++seqRef.current;
    setRecargando(true);
    setErrorRefresco(null);
    try {
      const [cita, mensajes] = await Promise.all([repo.getAppointment(id), repo.listAppointmentMessages(id)]);
      if (seq !== seqRef.current) return;
      hayDatosRef.current = true;
      setDatos({ cita, mensajes });
      setEstado('ok');
    } catch (error) {
      if (seq !== seqRef.current) return;
      const codigo = codigoDe(error);
      if (codigo === 'NO_PERMITIDO' || codigo === 'NO_EXISTE') {
        setEstado('sin-acceso');
      } else if (hayDatosRef.current) {
        setErrorRefresco(errorMessage(error));
      } else {
        setMensajeError(errorMessage(error));
        setEstado('error');
      }
    } finally {
      if (seq === seqRef.current) setRecargando(false);
    }
  }, [id]);

  useEffect(() => {
    if (!cargandoSesion && session) void refrescar();
  }, [cargandoSesion, session, refrescar]);

  if (cargandoSesion) return <Loading text="Cargando tu cita…" />;

  if (!session) {
    return (
      <EmptyState
        title="Ingresa para ver tu cita."
        text="Las citas y sus conversaciones son privadas."
        action={{ label: 'Ingresar', to: '/ingresar' }}
      />
    );
  }

  const cita = datos?.cita;
  const volver = cita
    ? cita.my_role === 'profesional'
      ? cita.kind === 'psicologia' ? '/psico' : '/nutri/citas'
      : session?.profile.role === 'admin' ? '/admin/citas' : '/solicitudes'
    : session?.profile.role === 'admin' ? '/admin/citas' : '/solicitudes';
  const fase = cita?.kind === 'nutricion' ? 2 : 3;

  const cuerpo = estado === 'sin-acceso' ? (
          <EmptyState
            title="No tienes acceso"
            text="Solo el paciente y el profesional de esta cita pueden verla."
            action={{ label: 'Volver al inicio', to: '/' }}
          />
        ) : estado === 'error' ? (
          <ErrorState message={mensajeError} onRetry={() => void refrescar()} />
        ) : estado === 'cargando' || !datos ? (
          <Loading text="Cargando tu cita…" />
        ) : (
          <PhaseGate phase={fase} title="Citas" back={{ to: '/', label: 'Volver al inicio' }}>
            <div className={embebido ? 'flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 md:p-5' : 'space-y-6'}>
              <EncabezadoCita cita={datos.cita} />

              {errorRefresco ? (
                <div role="alert" className="flex flex-col gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 sm:flex-row sm:items-center sm:justify-between">
                  <span>{errorRefresco}</span>
                  <Button variant="danger" size="md" onClick={() => void refrescar()}>Reintentar</Button>
                </div>
              ) : null}

              <PanelResponder cita={datos.cita} onChanged={() => void refrescar()} />

              <ChatCita
                cita={datos.cita}
                mensajes={datos.mensajes}
                miId={miId}
                cerrada={datos.cita.status === 'rechazada' || datos.cita.status === 'cancelada'}
                onRecargar={() => void refrescar()}
                recargando={recargando}
                fluido={embebido}
              />

              <CancelarCita cita={datos.cita} onCancelada={() => void refrescar()} />
            </div>
          </PhaseGate>
        );

  if (embebido) return <div className="flex min-h-0 flex-1 flex-col">{cuerpo}</div>;

  return (
    <>
      <PageHeader eyebrow="Citas" title="Tu cita" back={volver} />
      <section className="mx-auto max-w-3xl px-4 py-10">{cuerpo}</section>
    </>
  );
}

interface CancelarProps {
  cita: AppointmentSummary;
  onCancelada: () => void;
}

/** Cancelar una cita pendiente, o una aprobada que todavía no pasó. Pide un mensaje y confirma. */
function CancelarCita({ cita, onCancelada }: CancelarProps) {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [busy, setBusy] = useState(false);
  // Momento de abrir la página: basta para saber si la cita aprobada todavía no pasó.
  const [ahora] = useState(() => Date.now());

  const puedeCancelar = cita.status === 'pendiente'
    || (cita.status === 'aprobada' && cita.scheduled_at !== null && Date.parse(cita.scheduled_at) > ahora);
  if (!puedeCancelar) return null;

  const continuar = () => {
    const texto = motivo.trim();
    if (texto.length < MOTIVO_MIN || texto.length > MOTIVO_MAX) {
      setError(`Escribe un mensaje de ${MOTIVO_MIN} a ${MOTIVO_MAX} caracteres.`);
      return;
    }
    setError(null);
    setConfirmando(true);
  };

  const confirmar = async () => {
    setBusy(true);
    setError(null);
    try {
      await repo.cancelAppointment(cita.id, motivo.trim());
      setConfirmando(false);
      setAbierto(false);
      setMotivo('');
      onCancelada();
    } catch (err) {
      setConfirmando(false);
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (!abierto) {
    return (
      <div className="flex justify-end">
        <Button variant="ghost" onClick={() => setAbierto(true)}>Cancelar cita</Button>
      </div>
    );
  }

  return (
    <section aria-labelledby="titulo-cancelar" className="rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5 md:p-6">
      <h2 id="titulo-cancelar" className="display text-xl text-navy-900">Cancelar la cita</h2>
      <p className="mt-2 text-sm text-slate-600">El mensaje queda en el chat para la otra persona.</p>
      <div className="mt-4 space-y-4">
        <TextArea
          label="Motivo de la cancelación (obligatorio)"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          maxLength={MOTIVO_MAX}
          rows={3}
          error={error ?? undefined}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => { setAbierto(false); setError(null); setMotivo(''); }}>Volver</Button>
          <Button variant="danger" onClick={continuar}>Continuar</Button>
        </div>
      </div>
      {confirmando ? (
        <ConfirmDialog
          title="¿Cancelar esta cita?"
          text="La otra persona verá tu mensaje en el chat. Esta acción no se puede deshacer."
          confirmLabel="Sí, cancelar cita"
          busy={busy}
          onConfirm={() => void confirmar()}
          onCancel={() => setConfirmando(false)}
        />
      ) : null}
    </section>
  );
}
