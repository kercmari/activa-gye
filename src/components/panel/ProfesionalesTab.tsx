import { useState, type ReactNode } from 'react';
import { repo, type CareRequest, type Psychologist, type RatingSummary } from '../../data';
import { usePhase } from '../../auth/SettingsContext';
import { useAuth } from '../../auth/AuthContext';
import ListaPsicologos from '../psicologia/ListaPsicologos';
import AgendarCita from '../psicologia/AgendarCita';
import MisCitas from '../psicologia/MisCitas';
import { suscripcionVigente } from '../psicologia/acceso';
import ReviewsSection from '../reviews/ReviewsSection';
import ConfirmDialog from '../profile/ConfirmDialog';
import { useAsync } from '../profile/useAsync';
import { formatDateLong } from '../profile/labels';
import { Button, LinkButton } from '../ui/Button';
import { ErrorState, Loading, errorMessage } from '../ui/States';
import MiNutricionistaTab from './MiNutricionistaTab';
import ProfesionalElegidoCard from './ProfesionalElegidoCard';
import VitrinaNutricionistas from '../nutricion-solicitud/VitrinaNutricionistas';
import SolicitudAbierta from '../nutricion-solicitud/SolicitudAbierta';

/** Fecha corta del timestamp ISO (AAAA-MM-DD…) para formatDateLong. */
function dia(iso: string): string {
  return formatDateLong(iso.slice(0, 10));
}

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

/**
 * Paciente: solo sus profesionales elegidos, cada uno en una tarjeta (solicitar cita, ver perfil y eliminar).
 * Sin nutricionista o sin psicólogo, una tarjeta pequeña; el chooser del nutricionista aparece al pulsar «Elegir nutricionista».
 */
export function ProfesionalesPaciente() {
  const fase3 = usePhase(3);
  const { session } = useAuth();
  // Sube al cambiar o cancelar la atención: recarga la suscripción y la solicitud.
  const [version, setVersion] = useState(0);
  const sub = useAsync(() => repo.getMyPatientSubscription(), [version]);
  const vigente = sub.status === 'ok' && suscripcionVigente(sub.data);
  // Solicitud de nutricionista (la más reciente): decide qué tarjeta muestra.
  const care = useAsync(() => repo.getMyCareRequest(), [version]);
  const solicitud = care.status === 'ok' ? care.data : null;
  const aceptada = solicitud?.status === 'aceptada';
  const abiertaDirigida = solicitud?.status === 'abierta' && solicitud.nutritionist_id !== null;
  const abiertaSinDirigir = solicitud?.status === 'abierta' && solicitud.nutritionist_id === null;
  const [eligiendoNutri, setEligiendoNutri] = useState(false);
  // Psicólogo elegido: el de `preferred_psychologist` del perfil (lo fija la cita pedida).
  const preferido = session?.profile.preferred_psychologist ?? null;
  const psicologos = useAsync(() => (fase3 && vigente ? repo.listPsychologists() : Promise.resolve([])), [fase3, vigente, version]);
  const psicologo = psicologos.status === 'ok' ? psicologos.data.find((p) => p.id === preferido) ?? null : null;

  const nutriElegida = aceptada;
  const sinNutriElegida = care.status === 'ok' && !aceptada && vigente;
  const sinPsicoElegido = fase3 && vigente && psicologos.status === 'ok' && !psicologo;

  return (
    <div className="space-y-8">
      {sub.status === 'loading' ? <Loading text="Cargando tu suscripción…" /> : null}
      {sub.status === 'error' ? <ErrorState message={sub.message} onRetry={sub.reload} /> : null}
      {care.status === 'loading' ? <Loading text="Cargando tu solicitud…" /> : null}
      {care.status === 'error' ? <ErrorState message={care.message} onRetry={care.reload} /> : null}

      <ul aria-label="Tus profesionales" className="grid gap-6 md:grid-cols-2">
        {nutriElegida ? (
          <li>
            <NutricionistaElegida solicitud={solicitud!} fase3={fase3} onCambio={() => setVersion((v) => v + 1)} />
          </li>
        ) : null}
        {sinNutriElegida && !eligiendoNutri ? (
          <li>
            <TarjetaVacia titulo="Aún no tienes nutricionista">
              <Button variant="primary" onClick={() => setEligiendoNutri(true)}>Elegir nutricionista</Button>
            </TarjetaVacia>
          </li>
        ) : null}
        {fase3 && vigente && psicologos.status === 'loading' ? (
          <li><Loading text="Cargando tu psicólogo…" /></li>
        ) : null}
        {psicologo ? (
          <li>
            <PsicologoElegido psicologo={psicologo} />
          </li>
        ) : null}
        {sinPsicoElegido ? (
          <li>
            <TarjetaVacia titulo="Aún no tienes psicólogo">
              <LinkButton to="/psicologia" variant="primary">Elegir psicólogo</LinkButton>
            </TarjetaVacia>
          </li>
        ) : null}
      </ul>

      {/* Chooser del nutricionista, mientras no haya uno elegido (solo al pulsar «Elegir nutricionista»). */}
      {eligiendoNutri && sinNutriElegida ? (
        <div className="space-y-6">
          {abiertaSinDirigir ? <MiNutricionistaTab key={version} /> : null}
          {abiertaDirigida ? <SolicitudAbierta solicitud={solicitud!} /> : null}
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

      {sub.status === 'ok' && !vigente ? <Franja texto="Suscríbete para elegir tu nutricionista" /> : null}
      {fase3 && sub.status === 'ok' && !vigente ? <Franja texto="Suscríbete para elegir tu psicólogo" /> : null}
    </div>
  );
}

/** Tarjeta pequeña para «Aún no tienes …», con una sola acción debajo. */
function TarjetaVacia({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <article aria-label={titulo} className="flex h-full flex-col justify-between gap-5 rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
      <p className="font-extrabold text-navy-900">{titulo}</p>
      <div>{children}</div>
    </article>
  );
}

/** El nutricionista elegido: «Solicitar cita», «Ver perfil» y «Eliminar» (cancela la atención, con confirmación). */
function NutricionistaElegida({ solicitud, fase3, onCambio }: { solicitud: CareRequest; fase3: boolean; onCambio: () => void }) {
  const nutri = useAsync(() => repo.getMyNutritionist(), [solicitud.id]);
  // La foto no viene en my_nutritionist: se toma de la vitrina (list_nutritionists), la misma lista del panel «Ver perfil».
  const foto = useAsync(
    () => (solicitud.nutritionist_id
      ? repo.listNutritionists().then((lista) => lista.find((n) => n.id === solicitud.nutritionist_id)?.avatar_url ?? null)
      : Promise.resolve(null)),
    [solicitud.nutritionist_id],
  );
  const [agendar, setAgendar] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cancelar = async () => {
    setBusy(true);
    setError(null);
    try {
      await repo.cancelMyCareRequest(solicitud.id);
      setConfirmando(false);
      onCambio();
    } catch (e) {
      setError(errorMessage(e));
      setConfirmando(false);
    } finally {
      setBusy(false);
    }
  };

  if (nutri.status === 'loading') return <Loading text="Cargando a tu nutricionista…" />;
  if (nutri.status === 'error') return <ErrorState message={nutri.message} onRetry={nutri.reload} />;
  if (!nutri.data) return <ErrorState message="No encontramos a tu nutricionista. Vuelve a intentarlo." onRetry={nutri.reload} />;

  const { id, full_name: nombre } = nutri.data;
  return (
    <>
      <ProfesionalElegidoCard
        nombre={nombre}
        fotoPath={foto.status === 'ok' ? foto.data : null}
        rol="Nutricionista"
        linea={solicitud.accepted_at ? `Te atiende desde ${dia(solicitud.accepted_at)}` : 'Tu nutricionista'}
        onSolicitarCita={() => setAgendar(true)}
        onEliminar={() => setConfirmando(true)}
      >
        <PerfilNutricionista id={id} rating={nutri.data.rating} conResenas={fase3} />
      </ProfesionalElegidoCard>

      {error ? <p role="alert" className="mt-4 font-bold text-red-700">{error}</p> : null}
      {agendar ? <AgendarCita profesional={{ id, full_name: nombre }} tipo="nutricion" onDone={() => setAgendar(false)} /> : null}
      {confirmando ? (
        <ConfirmDialog
          title="¿Cancelar la atención?"
          text="Tu nutricionista dejará de acompañarte. Podrás pedir otro cuando quieras."
          confirmLabel="Sí, cancelar"
          busy={busy}
          onConfirm={cancelar}
          onCancel={() => setConfirmando(false)}
        />
      ) : null}
    </>
  );
}

/** Panel «Ver perfil» del nutricionista: calificación, datos de la ficha pública y, con la fase 3, la reseña. */
function PerfilNutricionista({ id, rating, conResenas }: { id: string; rating: RatingSummary; conResenas: boolean }) {
  const ficha = useAsync(() => repo.listNutritionists().then((lista) => lista.find((n) => n.id === id) ?? null), [id]);
  const { average, count } = rating;

  return (
    <>
      <p className="text-sm font-bold text-slate-600">
        {count > 0 && average !== null ? `★ ${average.toFixed(1).replace('.', ',')} (${count})` : 'Aún sin calificaciones'}
      </p>
      {ficha.status === 'loading' ? <Loading text="Cargando su perfil…" /> : null}
      {ficha.status === 'error' ? <ErrorState message={ficha.message} onRetry={ficha.reload} /> : null}
      {ficha.status === 'ok' && ficha.data ? (
        <dl className="space-y-2 text-sm text-slate-700">
          {ficha.data.specialty ? <div><dt className="inline font-bold">Especialidad: </dt><dd className="inline">{ficha.data.specialty}</dd></div> : null}
          {ficha.data.years_experience != null ? <div><dt className="inline font-bold">Experiencia: </dt><dd className="inline">{ficha.data.years_experience} años</dd></div> : null}
          {ficha.data.bio ? <p className="text-slate-600">{ficha.data.bio}</p> : null}
        </dl>
      ) : null}
      {conResenas ? <ReviewsSection target="nutricionista" targetId={id} canReview title="Califica a tu nutricionista" /> : null}
    </>
  );
}

/** El psicólogo elegido: «Solicitar cita» y «Ver perfil». Sin «Eliminar»: no hay acción para dejarlo. */
function PsicologoElegido({ psicologo }: { psicologo: Psychologist }) {
  const [agendar, setAgendar] = useState(false);

  return (
    <>
      <ProfesionalElegidoCard
        nombre={psicologo.full_name}
        fotoPath={psicologo.avatar_url}
        rol="Psicólogo"
        linea={psicologo.specialty ?? 'Tu psicólogo'}
        onSolicitarCita={() => setAgendar(true)}
      >
        <dl className="space-y-2 text-sm text-slate-700">
          {psicologo.specialty ? <div><dt className="inline font-bold">Especialidad: </dt><dd className="inline">{psicologo.specialty}</dd></div> : null}
          {psicologo.years_experience != null ? <div><dt className="inline font-bold">Experiencia: </dt><dd className="inline">{psicologo.years_experience} años</dd></div> : null}
          <div><dt className="inline font-bold">Citas atendidas: </dt><dd className="inline">{psicologo.appointments_done}</dd></div>
          {psicologo.bio ? <p className="text-slate-600">{psicologo.bio}</p> : null}
        </dl>
      </ProfesionalElegidoCard>
      {agendar ? (
        <AgendarCita profesional={{ id: psicologo.id, full_name: psicologo.full_name }} tipo="psicologia" onDone={() => setAgendar(false)} />
      ) : null}
    </>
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
