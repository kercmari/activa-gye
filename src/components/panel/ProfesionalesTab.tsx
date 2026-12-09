import { useState } from 'react';
import { repo } from '../../data';
import { usePhase } from '../../auth/SettingsContext';
import { useAuth } from '../../auth/AuthContext';
import ListaPsicologos from '../psicologia/ListaPsicologos';
import AgendarCita from '../psicologia/AgendarCita';
import MisCitas from '../psicologia/MisCitas';
import { suscripcionVigente } from '../psicologia/acceso';
import { useAsync } from '../profile/useAsync';
import { Button, LinkButton } from '../ui/Button';
import { ErrorState, Loading } from '../ui/States';
import CambiarNutricionista from './CambiarNutricionista';
import MiNutricionistaTab from './MiNutricionistaTab';
import VitrinaNutricionistas from '../nutricion-solicitud/VitrinaNutricionistas';
import SolicitudAbierta from '../nutricion-solicitud/SolicitudAbierta';

/** «Profesionales» (fase 2): el paciente lo ve arriba de /solicitudes; la administración ve su versión: pedir citas a cualquier profesional. */
export default function ProfesionalesTab() {
  const { session } = useAuth();
  if (session?.profile.role === 'admin') return <CitasAdministracion />;
  return <ProfesionalesPaciente />;
}

/**
 * Administración (súper admin): pide citas a cualquier nutricionista (fase 2) o psicólogo (fase 3),
 * sin plan y sin gastar consultas (migración 35). Abajo, «Mis citas».
 */
export function CitasAdministracion() {
  const fase3 = usePhase(3);
  const nutris = useAsync(() => repo.listNutritionists(), []);
  const [agendar, setAgendar] = useState<{ id: string; full_name: string } | null>(null);

  return (
    <div className="space-y-8">
      <p className="rounded-2xl bg-brand-blue/10 px-5 py-4 font-semibold text-navy-900">
        Como administración puedes pedir citas a cualquier profesional, sin plan y sin gastar consultas.
      </p>
      <section aria-labelledby="admin-nutris-titulo">
        <h2 id="admin-nutris-titulo" className="display mb-6 text-2xl text-navy-900">Nutricionistas</h2>
        {nutris.status === 'loading' ? <Loading text="Cargando nutricionistas…" /> : null}
        {nutris.status === 'error' ? <ErrorState message={nutris.message} onRetry={nutris.reload} /> : null}
        {nutris.status === 'ok' && nutris.data.length === 0 ? (
          <p className="rounded-2xl bg-white p-5 text-slate-600 shadow-xl shadow-navy-900/5">Aún no hay nutricionistas aprobados.</p>
        ) : null}
        {nutris.status === 'ok' && nutris.data.length > 0 ? (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {nutris.data.map((n) => (
              <li key={n.id} className="flex flex-col gap-3 rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5">
                <p className="font-extrabold text-navy-900">{n.full_name}</p>
                {n.specialty ? <p className="text-sm text-slate-600">{n.specialty}</p> : null}
                <Button variant="primary" onClick={() => setAgendar({ id: n.id, full_name: n.full_name })}>
                  Agendar cita
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        {agendar ? <AgendarCita profesional={agendar} tipo="nutricion" onDone={() => setAgendar(null)} /> : null}
      </section>

      {fase3 ? (
        <section aria-labelledby="admin-psicos-titulo">
          <h2 id="admin-psicos-titulo" className="display mb-6 text-2xl text-navy-900">Psicólogos</h2>
          <ListaPsicologos acceso="admin" />
        </section>
      ) : null}

      <section aria-labelledby="mis-citas-titulo">
        <h2 id="mis-citas-titulo" className="display mb-6 text-2xl text-navy-900">Mis citas</h2>
        <MisCitas />
      </section>
    </div>
  );
}

/** Paciente: nutricionista, con la fase 3 psicólogos y, abajo, «Mis citas». */
export function ProfesionalesPaciente() {
  const fase2 = usePhase(2);
  const fase3 = usePhase(3);
  // Sube al cambiar de nutricionista: recarga la suscripción y la pestaña «Tu nutricionista».
  const [version, setVersion] = useState(0);
  const sub = useAsync(() => repo.getMyPatientSubscription(), [version]);
  const vigente = sub.status === 'ok' && suscripcionVigente(sub.data);
  // Solicitud de nutricionista (la más reciente): decide qué muestra «Tu nutricionista».
  const care = useAsync(() => repo.getMyCareRequest(), [version]);
  const solicitud = care.status === 'ok' ? care.data : null;
  const aceptada = solicitud?.status === 'aceptada';
  const abiertaDirigida = solicitud?.status === 'abierta' && solicitud.nutritionist_id !== null;
  const abiertaSinDirigir = solicitud?.status === 'abierta' && solicitud.nutritionist_id === null;

  return (
    <div className="space-y-8">
      <section aria-labelledby="tu-nutricionista-titulo">
        {/* Visible solo si hay también bloque de psicólogos (fase 3); si no, el título de la página basta. */}
        <h3 id="tu-nutricionista-titulo" className={fase3 ? 'display mb-6 text-xl text-navy-900' : 'sr-only'}>Tu nutricionista</h3>

        {sub.status === 'loading' ? <Loading text="Cargando tu suscripción…" /> : null}
        {sub.status === 'error' ? <ErrorState message={sub.message} onRetry={sub.reload} /> : null}
        {sub.status === 'ok' && vigente && aceptada ? (
          <CambiarNutricionista actual={sub.data?.nutritionist_id ?? null} onCambiado={() => setVersion((v) => v + 1)} />
        ) : null}
        {sub.status === 'ok' && !vigente ? (
          <Franja texto="Suscríbete para elegir tu nutricionista" />
        ) : null}

        {care.status === 'loading' ? <Loading text="Cargando tu solicitud…" /> : null}
        {care.status === 'error' ? <ErrorState message={care.message} onRetry={care.reload} /> : null}

        {care.status === 'ok' && (aceptada || abiertaSinDirigir) ? (
          <div className="mt-6">
            <MiNutricionistaTab key={version} />
          </div>
        ) : null}

        {care.status === 'ok' && fase2 && solicitud && abiertaDirigida ? (
          <div className="mt-6">
            <SolicitudAbierta solicitud={solicitud} />
          </div>
        ) : null}

        {/* Tras aprobar el pago queda una solicitud de la bolsa (sin dirigir): el paciente igual puede elegir a quién enviarla. */}
        {care.status === 'ok' && fase2 && vigente && !aceptada ? (
          <div className="mt-6">
            <VitrinaNutricionistas
              key={version}
              nota={
                abiertaDirigida
                  ? 'Puedes cambiar a quién se la envías.'
                  : abiertaSinDirigir
                    ? 'Elige a tu nutricionista y cuéntale qué quieres lograr: tu solicitud le llega directo.'
                    : undefined
              }
            />
          </div>
        ) : null}

        {fase2 && vigente ? <CitaConNutricionista key={version} /> : null}
      </section>

      {fase3 ? (
        <section aria-labelledby="psicologos-titulo">
          {sub.status === 'loading' ? <Loading text="Cargando psicólogos…" /> : null}
          {sub.status === 'error' ? <ErrorState message={sub.message} onRetry={sub.reload} /> : null}
          {sub.status === 'ok' && vigente ? (
            <>
              <h3 id="psicologos-titulo" className="display mb-6 text-xl text-navy-900">Elige tu psicólogo</h3>
              <ListaPsicologos acceso="suscrito" />
            </>
          ) : null}
          {sub.status === 'ok' && !vigente ? (
            <>
              <h3 id="psicologos-titulo" className="sr-only">Psicólogos</h3>
              <Franja texto="Suscríbete para elegir tu psicólogo" />
            </>
          ) : null}
        </section>
      ) : null}

      {fase2 ? (
        <section aria-labelledby="mis-citas-titulo">
          <h2 id="mis-citas-titulo" className="display mb-6 text-2xl text-navy-900">Mis citas</h2>
          <MisCitas />
        </section>
      ) : null}
    </div>
  );
}

/** Botón «Agendar cita con tu nutricionista»: solo con un nutricionista asignado (solicitud aceptada). */
function CitaConNutricionista() {
  const asignado = useAsync(async () => {
    const care = await repo.getMyCareRequest();
    if (!care || care.status !== 'aceptada' || !care.nutritionist_id) return null;
    const nutri = await repo.getMyNutritionist();
    return { id: care.nutritionist_id, full_name: nutri?.full_name ?? 'tu nutricionista' };
  }, []);
  const [agendar, setAgendar] = useState(false);

  if (asignado.status === 'loading') return <Loading text="Cargando tu nutricionista…" />;
  if (asignado.status === 'error') return <ErrorState message={asignado.message} onRetry={asignado.reload} />;
  if (!asignado.data) return null;

  return (
    <div className="mt-6">
      <Button variant="primary" onClick={() => setAgendar(true)}>Agendar cita con tu nutricionista</Button>
      {agendar ? (
        <AgendarCita profesional={asignado.data} tipo="nutricion" onDone={() => setAgendar(false)} />
      ) : null}
    </div>
  );
}

/** Franja que lleva a pagar la suscripción (Mi plan → Plan y pagos). */
function Franja({ texto }: { texto: string }) {
  return (
    <section aria-label="Suscripción" className="flex flex-wrap items-center justify-between gap-4 rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
      <p className="font-extrabold text-navy-900">{texto}</p>
      <LinkButton to="/mi-plan/suscripcion" variant="primary">Suscribirme</LinkButton>
    </section>
  );
}
