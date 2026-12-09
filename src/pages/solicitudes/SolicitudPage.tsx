import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { useAuth } from '../../auth/AuthContext';
import PhaseGate from '../../components/PhaseGate';
import ChatSolicitud from '../../components/solicitudes/ChatSolicitud';
import EncabezadoSolicitud from '../../components/solicitudes/EncabezadoSolicitud';
import PanelRespuesta from '../../components/solicitudes/PanelRespuesta';
import PageHeader from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Loading, errorMessage } from '../../components/ui/States';
import { repo, type CareMessage, type CareThread } from '../../data';

/** Código del error (AppError) o cadena vacía. */
function codigoDe(error: unknown): string {
  return typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : '';
}

interface Datos {
  hilo: CareThread;
  mensajes: CareMessage[];
}

/** Página de una solicitud (`/solicitudes/:id`): la ven el paciente, su nutricionista y la administración. */
export default function SolicitudPage() {
  const { id = '' } = useParams();
  return (
    <>
      <PageHeader eyebrow="Solicitudes" title="Tu solicitud" back="/solicitudes" />
      <section className="mx-auto max-w-3xl px-4 py-10">
        {/* Con la fase 2 apagada no se pide nada: la URL abierta a mano muestra el aviso. */}
        <PhaseGate phase={2} title="Solicitudes" back={{ to: '/', label: 'Volver al inicio' }}>
          <ContenidoSolicitud id={id} />
        </PhaseGate>
      </section>
    </>
  );
}

interface ContenidoProps {
  id: string;
  /** Dentro del panel de «Mensajes»: alto fijo y scroll propio del chat (sin cabecera de página). */
  embebido?: boolean;
}

/** Carga la solicitud y el chat, y muestra cargando, sin acceso, error o el hilo. */
export function ContenidoSolicitud({ id, embebido = false }: ContenidoProps) {
  const { session, loading: cargandoSesion } = useAuth();
  const miId = session?.user.id ?? '';

  const [datos, setDatos] = useState<Datos | null>(null);
  const [estado, setEstado] = useState<'cargando' | 'ok' | 'error' | 'sin-acceso'>('cargando');
  const [mensajeError, setMensajeError] = useState('');
  const [recargando, setRecargando] = useState(false);
  const [errorRefresco, setErrorRefresco] = useState<string | null>(null);
  const seqRef = useRef(0);
  const hayDatosRef = useRef(false);

  // Carga la solicitud y el chat. Descarta respuestas viejas si se pide de nuevo antes de terminar.
  const refrescar = useCallback(async () => {
    const seq = ++seqRef.current;
    setRecargando(true);
    setErrorRefresco(null);
    try {
      const [hilo, mensajes] = await Promise.all([repo.getCareThread(id), repo.listCareMessages(id)]);
      if (seq !== seqRef.current) return;
      hayDatosRef.current = true;
      setDatos({ hilo, mensajes });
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

  // Al volver a la pestaña se actualiza el chat; el listener se quita al desmontar.
  const conSesion = Boolean(session);
  useEffect(() => {
    if (!conSesion) return;
    const alVolver = () => {
      if (document.visibilityState === 'visible') void refrescar();
    };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [conSesion, refrescar]);

  if (cargandoSesion) return <Loading text="Cargando tu solicitud…" />;

  if (!session) {
    return (
      <EmptyState
        title="Ingresa para ver tu solicitud."
        text="Las solicitudes y sus conversaciones son privadas."
        action={{ label: 'Ingresar', to: '/ingresar' }}
      />
    );
  }

  const rol = session.profile.role === 'admin' ? 'admin' : session.profile.role === 'nutricionista' ? 'nutricionista' : 'usuario';

  if (estado === 'sin-acceso') {
    return (
      <EmptyState
        title="No tienes acceso"
        text="Solo el paciente, su nutricionista y la administración pueden ver esta solicitud."
        action={{ label: 'Volver al inicio', to: '/' }}
      />
    );
  }

  if (estado === 'error') {
    return <ErrorState message={mensajeError} onRetry={() => void refrescar()} />;
  }

  if (estado === 'cargando' || !datos) return <Loading text="Cargando tu solicitud…" />;

  return (
    <div className={embebido ? 'flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 md:p-5' : 'space-y-6'}>
      <EncabezadoSolicitud hilo={datos.hilo} miRol={rol} />

      {errorRefresco ? (
        <div role="alert" className="flex flex-col gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 sm:flex-row sm:items-center sm:justify-between">
          <span>{errorRefresco}</span>
          <Button variant="danger" size="md" onClick={() => void refrescar()}>Reintentar</Button>
        </div>
      ) : null}

      {datos.hilo.can_respond && datos.hilo.status === 'abierta' ? (
        <PanelRespuesta
          onResponder={async (aceptar, mensaje) => {
            await repo.respondCareRequest(id, aceptar, mensaje);
            void refrescar();
          }}
        />
      ) : null}

      <div className="flex justify-end">
        <Button variant="secondary" size="md" onClick={() => void refrescar()} disabled={recargando}>
          {recargando ? 'Actualizando…' : 'Actualizar'}
        </Button>
      </div>

      <ChatSolicitud
        mensajes={datos.mensajes}
        miId={miId}
        fluido={embebido}
        cerrada={datos.hilo.status === 'finalizada' || datos.hilo.status === 'cancelada'}
        puedeEscribir={datos.hilo.can_write}
        onEnviar={async (texto) => {
          await repo.sendCareMessage(id, texto);
          void refrescar();
        }}
      />
    </div>
  );
}
