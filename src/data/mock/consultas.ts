/**
 * Consultas y solicitudes de nutricionista en el simulador (ronda 22). Aplica las MISMAS reglas que las RPC
 * de la base (docs/superpowers/plans/2026-12-05-ronda22-consultas-solicitudes.md, secciones 1, 2 y 4).
 * Tablas en localStorage: care_requests, care_messages, patient_subscriptions, appointments,
 * appointment_messages, notifications, users, mock_fases.
 * Se une a accountsPart (accounts.ts), así que no hace falta tocar index.ts.
 */
import type {
  AdminCareRequestRow, Appointment, CareMessage, CareRequest, CareThread, ConsultBalance,
  MyThread, NutritionistCard, Repo,
} from '../types';
import { AppError } from '../types';
import { MENSAJES } from '../supabase/errors';
import { readTable, writeTable, currentUser, wait, type StoredUser } from './store';
import { fase2Activa, nutriConCupo, planById, recetasPart } from './recetas';

const T = {
  care: 'care_requests',
  messages: 'care_messages',
  subs: 'patient_subscriptions',
  appointments: 'appointments',
  auto: 'auto_approval',
  citaMensajes: 'appointment_messages',
  notices: 'notifications',
  fases: 'mock_fases',
} as const;

/** Suscripción de paciente con sus consultas (patient_subscriptions). */
type PatSub = {
  id: string; user_id: string; plan_id: string; status: string; current_period_end: string | null; consults_left?: number;
};
type CareMsg = { id: string; care_request_id: string; sender_id: string; body: string; event: CareMessage['event']; is_auto?: boolean; created_at: string };
/** Aprobación automática del profesional (la misma tabla que citas.ts). */
type AutoRow = { user_id: string; on: boolean; reply: string | null };
type CitaRow = Appointment & { subscription_id?: string | null };
type CitaMsg = { id: string; appointment_id: string; body: string; created_at: string };

/** Mensajes de error: los textos en español están en supabase/errors.ts (una sola fuente). */
const err = (code: string) => new AppError(code, MENSAJES[code] ?? 'Algo salió mal. Inténtalo de nuevo.');

const iso = (ms: number = Date.now()) => new Date(ms).toISOString();
const newId = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const users = () => readTable<StoredUser>('users');
const userById = (id: string) => users().find((u) => u.id === id);
const cares = () => readTable<CareRequest>(T.care);
const mensajesDeHilo = (id: string) => readTable<CareMsg>(T.messages).filter((m) => m.care_request_id === id)
  .sort((a, b) => a.created_at.localeCompare(b.created_at));
const faseTres = (): boolean => readTable<{ phase3?: boolean }>(T.fases)[0]?.phase3 === true;

function requireMe(): StoredUser {
  const u = currentUser();
  if (!u) throw err('SIN_SESION');
  return u;
}

/** Suscripción de paciente vigente, o undefined. */
function subVigente(userId: string): PatSub | undefined {
  const ahora = Date.now();
  return readTable<PatSub>(T.subs).find((s) => s.user_id === userId && s.status === 'activa'
    && s.current_period_end !== null && Date.parse(s.current_period_end) > ahora);
}

function addMsg(m: Omit<CareMsg, 'id' | 'created_at'>, cuando: string = iso()): void {
  writeTable(T.messages, [...readTable<CareMsg>(T.messages), { ...m, id: newId('hilo'), created_at: cuando }]);
}

/** Mismo criterio que los avisos de la ronda 21: sin duplicar un aviso sin leer del mismo enlace. */
function notify(userId: string, kind: string, title: string, link: string): void {
  const rows = readTable<{ user_id: string; link: string | null; read_at: string | null }>(T.notices);
  if (rows.some((n) => n.user_id === userId && n.link === link && n.read_at === null)) return;
  writeTable(T.notices, [...readTable<Record<string, unknown>>(T.notices), {
    id: newId('aviso'), user_id: userId, kind, title, body: null, link, read_at: null, created_at: iso(),
  }]);
}

const administradores = () => users().filter((u) => u.profile.role === 'admin').map((u) => u.id);

/** Participantes del hilo: paciente, nutricionista y administración. Otros → NO_PERMITIDO. */
function hiloDeParticipante(id: string, me: StoredUser): CareRequest {
  const fila = cares().find((c) => c.id === id);
  const participa = fila !== undefined && (fila.patient_id === me.id || fila.nutritionist_id === me.id || me.profile.role === 'admin');
  if (!fila || !participa) throw err('NO_PERMITIDO');
  return fila;
}

/* ------------------------------------------------------------------ consultas */

async function getMyConsultBalance(): Promise<ConsultBalance | null> {
  await wait();
  const me = requireMe();
  const sub = subVigente(me.id);
  if (!sub) return null;
  const plan = planById(sub.plan_id);
  return { left: sub.consults_left ?? 0, quota: plan?.consult_quota ?? 0, period_end: sub.current_period_end ?? '' };
}

/* ------------------------------------------------------------------ vitrina y solicitud */

async function listNutritionists(): Promise<NutritionistCard[]> {
  await wait();
  requireMe();
  // Como la base: con la fase 2 apagada la vitrina queda vacía.
  if (!fase2Activa()) return [];
  return users()
    .filter((u) => u.profile.role === 'nutricionista' && u.profile.nutri_status === 'aprobado')
    .map((u) => ({
      id: u.id,
      full_name: u.profile.full_name,
      avatar_url: null,
      specialty: u.profile.specialty ?? null,
      years_experience: u.profile.years_experience ?? null,
      bio: u.profile.bio ?? null,
      has_room: nutriConCupo(u.id),
    }));
}

async function requestNutritionist(nutritionistId: string, message: string): Promise<string> {
  await wait();
  const me = requireMe();
  if (!fase2Activa()) throw err('FASE_NO_ACTIVA');
  if (me.profile.role !== 'usuario') throw err('NO_PERMITIDO');
  if (!subVigente(me.id)) throw err('SIN_SUSCRIPCION');

  const texto = message.trim();
  if (texto.length < 10 || texto.length > 1000) throw err('SOLICITUD_MENSAJE');

  const nutri = userById(nutritionistId);
  if (!nutri || nutri.profile.role !== 'nutricionista' || nutri.profile.nutri_status !== 'aprobado') {
    throw err('PROFESIONAL_NO_VALIDO');
  }
  const filas = cares();
  if (filas.some((c) => c.patient_id === me.id && c.status === 'aceptada')) throw err('NUTRI_YA_ASIGNADO');
  if (!nutriConCupo(nutritionistId, me.id)) throw err('NUTRI_SIN_CUPO');

  // Si ya tiene una abierta (de la bolsa o dirigida a otra), se actualiza esa fila: solo puede haber una.
  const abierta = filas.find((c) => c.patient_id === me.id && c.status === 'abierta');
  const id = abierta?.id ?? newId('atencion');
  if (abierta) {
    writeTable(T.care, filas.map((c) => (c.id === id ? { ...c, nutritionist_id: nutritionistId, message: texto } : c)));
  } else {
    const nueva: CareRequest = {
      id, patient_id: me.id, nutritionist_id: nutritionistId, status: 'abierta', message: texto,
      created_at: iso(), accepted_at: null, closed_at: null, origin: 'plataforma',
    };
    writeTable(T.care, [...filas, nueva]);
  }
  addMsg({ care_request_id: id, sender_id: me.id, body: texto, event: 'solicitud', is_auto: false });

  const enlace = `/solicitudes/${id}`;
  notify(nutritionistId, 'solicitud', 'Nueva solicitud de paciente', enlace);
  for (const adminId of administradores()) notify(adminId, 'solicitud', 'Nueva solicitud de nutricionista', enlace);

  // Aprobación automática (ronda 22e): con el interruptor encendido y respuesta, se acepta al instante.
  // Solo si hay cupo; el mensaje automático va después del de la paciente.
  const auto = readTable<AutoRow>(T.auto).find((a) => a.user_id === nutritionistId);
  if (auto?.on && auto.reply && nutriConCupo(nutritionistId, me.id)) {
    writeTable(T.care, cares().map((c) => (c.id === id ? { ...c, status: 'aceptada' as const, nutritionist_id: nutritionistId, accepted_at: iso() } : c)));
    addMsg({ care_request_id: id, sender_id: nutritionistId, body: auto.reply, event: 'aceptada', is_auto: true }, iso(Date.now() + 1));
    notify(me.id, 'solicitud', 'Tu solicitud fue aceptada', enlace);
  }
  return id;
}

/* ------------------------------------------------------------------ hilo */

async function getCareThread(id: string): Promise<CareThread> {
  await wait();
  const me = requireMe();
  const fila = hiloDeParticipante(id, me);
  const paciente = userById(fila.patient_id);
  const nutri = fila.nutritionist_id ? userById(fila.nutritionist_id) : undefined;
  return {
    id: fila.id,
    status: fila.status,
    created_at: fila.created_at,
    patient: { id: fila.patient_id, full_name: paciente?.profile.full_name ?? 'Sin nombre', avatar_url: null },
    nutritionist: nutri ? { id: nutri.id, full_name: nutri.profile.full_name, avatar_url: null } : null,
    can_respond: me.profile.role === 'nutricionista' && fila.nutritionist_id === me.id && fila.status === 'abierta',
    can_write: fila.status === 'abierta' || fila.status === 'aceptada',
  };
}

async function listCareMessages(id: string): Promise<CareMessage[]> {
  await wait();
  const me = requireMe();
  hiloDeParticipante(id, me);
  return mensajesDeHilo(id).map((m) => {
    const autor = userById(m.sender_id);
    const rol = autor?.profile.role;
    return {
      ...m,
      is_auto: m.is_auto ?? false,
      sender_name: autor?.profile.full_name ?? 'Sin nombre',
      sender_role: rol === 'admin' ? 'admin' : rol === 'nutricionista' ? 'nutricionista' : 'usuario',
    };
  });
}

async function sendCareMessage(id: string, body: string): Promise<void> {
  await wait();
  const me = requireMe();
  const fila = hiloDeParticipante(id, me);
  if (fila.status === 'finalizada' || fila.status === 'cancelada') throw err('CHAT_CERRADO');
  const texto = body.trim();
  if (texto.length < 1 || texto.length > 1000) throw err('DATOS_INVALIDOS');
  addMsg({ care_request_id: id, sender_id: me.id, body: texto, event: null, is_auto: false });

  // Avisa a los otros participantes; nadie se avisa a sí mismo.
  const destinos = new Set<string>([fila.patient_id, ...administradores()]);
  if (fila.nutritionist_id) destinos.add(fila.nutritionist_id);
  destinos.delete(me.id);
  for (const destino of destinos) notify(destino, 'solicitud', 'Nuevo mensaje en tu solicitud', `/solicitudes/${id}`);
}

async function respondCareRequest(id: string, accept: boolean, message: string): Promise<void> {
  await wait();
  const me = requireMe();
  const fila = cares().find((c) => c.id === id);
  if (!fila || me.profile.role !== 'nutricionista' || fila.nutritionist_id !== me.id) throw err('NO_PERMITIDO');
  if (fila.status !== 'abierta') throw err('ESTADO_INVALIDO');
  const texto = message.trim();
  if (texto.length < 3 || texto.length > 1000) throw err('SOLICITUD_MENSAJE');

  if (accept) {
    if (cares().some((c) => c.patient_id === fila.patient_id && c.status === 'aceptada' && c.id !== id)) {
      throw err('NUTRI_YA_ASIGNADO');
    }
    // Mismas reglas que accept_care_request (cupo incluido).
    await recetasPart.acceptCareRequest!(id);
  } else {
    writeTable(T.care, cares().map((c) => (c.id === id ? { ...c, status: 'cancelada' as const, closed_at: iso() } : c)));
    notify(fila.patient_id, 'solicitud', 'Tu solicitud fue rechazada', `/solicitudes/${id}`);
  }
  addMsg({ care_request_id: id, sender_id: me.id, body: texto, event: accept ? 'aceptada' : 'rechazada', is_auto: false });
}

/* ------------------------------------------------------------------ listas */

async function listMyThreads(): Promise<MyThread[]> {
  await wait();
  const me = requireMe();
  if (me.profile.role !== 'usuario') return [];

  const hilos: MyThread[] = [];
  for (const fila of cares().filter((c) => c.patient_id === me.id && c.nutritionist_id !== null)) {
    const mensajes = mensajesDeHilo(fila.id);
    const ultimo = mensajes[mensajes.length - 1];
    if (!ultimo) continue;
    hilos.push({
      type: 'solicitud',
      id: fila.id,
      professional_name: userById(fila.nutritionist_id!)?.profile.full_name ?? 'Nutricionista',
      professional_role: 'nutricionista',
      status: fila.status,
      last_message: ultimo.body,
      last_at: ultimo.created_at,
      link: `/solicitudes/${fila.id}`,
    });
  }

  // Citas del paciente, solo con su fase encendida.
  const citas = readTable<CitaRow>(T.appointments).filter((c) => c.patient_id === me.id);
  const mensajesCita = readTable<CitaMsg>(T.citaMensajes);
  for (const cita of citas) {
    if (cita.kind === 'nutricion' ? !fase2Activa() : !faseTres()) continue;
    const de = mensajesCita.filter((m) => m.appointment_id === cita.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
    const ultimo = de[de.length - 1];
    hilos.push({
      type: 'cita',
      id: cita.id,
      professional_name: userById(cita.professional_id)?.profile.full_name ?? 'Profesional',
      professional_role: cita.kind === 'psicologia' ? 'psicologo' : 'nutricionista',
      status: cita.status,
      last_message: ultimo?.body ?? null,
      last_at: ultimo?.created_at ?? cita.created_at,
      link: `/citas/${cita.id}`,
    });
  }
  return hilos.sort((a, b) => b.last_at.localeCompare(a.last_at));
}

async function adminListCareRequests(): Promise<AdminCareRequestRow[]> {
  await wait();
  const me = requireMe();
  if (me.profile.role !== 'admin') throw err('SOLO_ADMIN');
  return filasDeHilos((c) => c.nutritionist_id !== null);
}

async function listMyCareConversations(): Promise<AdminCareRequestRow[]> {
  await wait();
  const me = requireMe();
  if (me.profile.role !== 'nutricionista' || !fase2Activa()) return [];
  return filasDeHilos((c) => c.nutritionist_id === me.profile.id && c.status === 'aceptada');
}

function filasDeHilos(incluir: (c: ReturnType<typeof cares>[number]) => boolean): AdminCareRequestRow[] {
  return cares()
    .filter((c) => incluir(c) && (c.status === 'abierta' || c.status === 'aceptada'))
    .map((c): AdminCareRequestRow => {
      const ultimo = mensajesDeHilo(c.id).at(-1);
      return {
        id: c.id,
        status: c.status === 'aceptada' ? 'aceptada' : 'abierta',
        patient_name: userById(c.patient_id)?.profile.full_name ?? 'Sin nombre',
        nutritionist_name: userById(c.nutritionist_id!)?.profile.full_name ?? 'Sin nombre',
        last_message: ultimo?.body ?? null,
        last_at: ultimo?.created_at ?? c.created_at,
      };
    })
    .sort((a, b) => b.last_at.localeCompare(a.last_at));
}

export const consultasPart: Partial<Repo> = {
  getMyConsultBalance,
  listNutritionists,
  requestNutritionist,
  getCareThread,
  listCareMessages,
  sendCareMessage,
  respondCareRequest,
  listMyThreads,
  adminListCareRequests,
  listMyCareConversations,
};
