/**
 * Psicólogos y citas en el simulador (ronda 21). Aplica las MISMAS reglas que las RPC de la base
 * (docs/superpowers/plans/2026-12-04-ronda21-psicologos-citas.md, secciones 6 y 7).
 * Tablas en localStorage: appointments, appointment_messages, auto_approval; usa users, care_requests,
 * patient_subscriptions, notifications y mock_fases (fase 2 y 3).
 * Hora de Guayaquil: UTC-5 fijo (sin horario de verano).
 */
import type {
  Appointment, AppointmentMessage, AppointmentSummary, AutoApproval, CitaEstado, CitaFranja, CitaModo, CitaTipo,
  Psychologist, Repo, Role,
} from '../types';
import { AppError } from '../types';
import { readTable, writeTable, currentUser, nowIso, wait, type StoredUser } from './store';
import { fase2Activa } from './recetas';
import { MENSAJES } from '../supabase/errors';

const GYE_MS = 5 * 60 * 60 * 1000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const T = {
  appointments: 'appointments',
  messages: 'appointment_messages',
  auto: 'auto_approval',
  care: 'care_requests',
  subs: 'patient_subscriptions',
  notices: 'notifications',
  fases: 'mock_fases',
} as const;

/** Ronda 22: la cita guarda la suscripción que pagó su consulta (para devolverla). */
type AppointmentRow = Appointment & { subscription_id?: string | null };
/** Suscripción de paciente con sus consultas (patient_subscriptions). */
type SubLite = { id: string; user_id: string; status: string; current_period_end: string | null; consults_left?: number };
type MessageRow = AppointmentMessage;
type AutoRow = { user_id: string; on: boolean; reply: string | null };
type NoticeRow = { id: string; user_id: string; kind: string; title: string; body: string | null; link: string | null; read_at: string | null; created_at: string };

/** Mensajes de error con los códigos de la sección 6 (los textos en español están en errors.ts). */
const invalido = () => new AppError('DATOS_INVALIDOS', 'Revisa los datos e inténtalo de nuevo.');
const err = (code: string) => new AppError(code, MENSAJE[code] ?? MENSAJES[code] ?? 'Algo salió mal. Inténtalo de nuevo.');
const MENSAJE: Record<string, string> = {
  NO_PERMITIDO: 'No tienes permiso para hacer esto.',
  SIN_SUSCRIPCION: 'Necesitas una suscripción activa.',
  FASE_NO_ACTIVA: 'Esta función aún no está habilitada.',
  PROFESIONAL_NO_VALIDO: 'Ese profesional no puede atender esta cita. Elige otro.',
  CITA_FECHA: 'Elige un día desde mañana y hasta dentro de 60 días.',
  CITA_LIMITE: 'Ya tienes 2 solicitudes pendientes con este profesional. Espera su respuesta antes de pedir otra.',
  CITA_MENSAJE: 'El mensaje debe tener entre 3 y 1000 caracteres.',
  CHAT_CERRADO: 'Esta cita ya no admite mensajes porque fue rechazada o cancelada.',
  ESTADO_INVALIDO: 'Esta cita ya no se puede cambiar.',
  SIN_SESION: 'Inicia sesión para continuar.',
};

/* ------------------------------------------------------------------ utilidades */

const iso = (ms: number = Date.now()) => new Date(ms).toISOString();
const newId = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
/** Día 'AAAA-MM-DD' en Guayaquil para un instante. */
const gyeDay = (ms: number = Date.now()) => new Date(ms - GYE_MS).toISOString().slice(0, 10);
const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const esFechaReal = (s: string) => {
  if (!DATE_RE.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
};
/** Franja a hora de Guayaquil: 09:00 mañana, 15:00 tarde. */
const horaDe = (date: string, slot: CitaFranja) => `${date}T${slot === 'manana' ? '09:00' : '15:00'}:00-05:00`;

const users = () => readTable<StoredUser>('users');
const userById = (id: string) => users().find((u) => u.id === id);
const faseActiva = (n: 2 | 3) => (n === 2 ? fase2Activa() : readTable<{ phase3?: boolean }>(T.fases)[0]?.phase3 === true);

function requireMe(): StoredUser {
  const u = currentUser();
  if (!u) throw err('SIN_SESION');
  return u;
}

/** Texto de mensaje: sin espacios de sobra; fuera de [min, max] → CITA_MENSAJE. */
function mensajeValido(texto: string, min: number, max: number): string {
  const t = texto.trim();
  if (t.length < min || t.length > max) throw err('CITA_MENSAJE');
  return t;
}

function notify(userId: string, kind: string, title: string, body: string | null, link: string | null, dedupe = false): void {
  const rows = readTable<NoticeRow>(T.notices);
  // Sin duplicados: si ya hay un aviso de esta cita sin leer, no se agrega otro.
  if (dedupe && link && rows.some((n) => n.user_id === userId && n.link === link && n.read_at === null)) return;
  writeTable(T.notices, [...rows, { id: newId('aviso'), user_id: userId, kind, title, body, link, read_at: null, created_at: iso() }]);
}

function addMessage(m: Omit<MessageRow, 'id' | 'created_at'>): MessageRow {
  const row: MessageRow = { ...m, id: newId('msg'), created_at: iso() };
  writeTable(T.messages, [...readTable<MessageRow>(T.messages), row]);
  return row;
}

/** Devuelve la consulta a la suscripción que la pagó, si sigue vigente (rechazar o cancelar). */
function devolverConsulta(cita: AppointmentRow): void {
  if (!cita.subscription_id) return;
  const ahora = Date.now();
  writeTable(T.subs, readTable<SubLite>(T.subs).map((s) => (s.id === cita.subscription_id
    && s.status === 'activa' && s.current_period_end !== null && Date.parse(s.current_period_end) > ahora
    ? { ...s, consults_left: (s.consults_left ?? 0) + 1 }
    : s)));
}

function saveAppointment(cita: AppointmentRow): void {
  writeTable(T.appointments, readTable<AppointmentRow>(T.appointments).map((c) => (c.id === cita.id ? cita : c)));
}

/** Cita si yo participo; si no, NO_PERMITIDO (no revelamos que existe). */
function citaDeParticipante(id: string, me: StoredUser): AppointmentRow {
  const cita = readTable<AppointmentRow>(T.appointments).find((c) => c.id === id);
  if (!cita || (cita.patient_id !== me.id && cita.professional_id !== me.id)) throw err('NO_PERMITIDO');
  return cita;
}

function resumen(cita: AppointmentRow, me: StoredUser): AppointmentSummary {
  const soyPaciente = cita.patient_id === me.id;
  const otro = userById(soyPaciente ? cita.professional_id : cita.patient_id);
  const mensajes = readTable<MessageRow>(T.messages).filter((m) => m.appointment_id === cita.id);
  const ultimo = mensajes.reduce<string | null>((max, m) => (max === null || m.created_at > max ? m.created_at : max), null);
  return {
    ...cita,
    other_name: otro?.profile.full_name ?? 'Sin nombre',
    other_avatar_url: null,
    my_role: soyPaciente ? 'paciente' : 'profesional',
    last_message_at: ultimo,
    unread: 0,
  };
}

/** Pendientes primero; luego las próximas aprobadas (por fecha); luego el resto (más nueva primero). */
function ordenar(rows: AppointmentSummary[]): AppointmentSummary[] {
  const ahora = Date.now();
  const grupo = (c: AppointmentSummary) => {
    if (c.status === 'pendiente') return 0;
    if (c.status === 'aprobada' && c.scheduled_at && Date.parse(c.scheduled_at) > ahora) return 1;
    return 2;
  };
  return [...rows].sort((a, b) => {
    const ga = grupo(a);
    const gb = grupo(b);
    if (ga !== gb) return ga - gb;
    if (ga === 1) return (a.scheduled_at ?? '').localeCompare(b.scheduled_at ?? '');
    return b.created_at.localeCompare(a.created_at);
  });
}

/* ------------------------------------------------------------------ vitrina */

async function listPsychologists(): Promise<Psychologist[]> {
  await wait();
  // Como la base: sin la fase 3 la vitrina queda vacía.
  if (!faseActiva(3)) return [];
  const ahora = Date.now();
  const citas = readTable<AppointmentRow>(T.appointments);
  return users()
    // El rol «psicologo» solo lo pone la administración al aprobar la cuenta.
    .filter((u) => u.profile.role === 'psicologo')
    .map((u) => ({
      id: u.id,
      full_name: u.profile.full_name,
      avatar_url: null,
      specialty: u.profile.specialty ?? null,
      years_experience: u.profile.years_experience ?? null,
      bio: u.profile.bio ?? null,
      appointments_done: citas.filter((c) => c.professional_id === u.id && c.status === 'aprobada'
        && c.scheduled_at !== null && Date.parse(c.scheduled_at) < ahora).length,
    }));
}

/* ------------------------------------------------------------------ pedir cita */

async function requestAppointment(input: {
  professionalId: string; kind: CitaTipo; date: string; slot: CitaFranja; mode: CitaModo; message: string;
}): Promise<Appointment> {
  await wait();
  const me = requireMe();
  // La administración pide citas a cualquier profesional, sin plan, sin consultas y sin tope de pendientes (migración 35).
  const esAdmin = me.profile.role === 'admin';
  if (me.profile.role !== 'usuario' && !esAdmin) throw err('NO_PERMITIDO');

  const ahora = Date.now();
  const suscripcion = esAdmin ? undefined : readTable<SubLite>(T.subs)
    .find((s) => s.user_id === me.id && s.status === 'activa' && s.current_period_end !== null && Date.parse(s.current_period_end) > ahora);
  if (!esAdmin && !suscripcion) throw err('SIN_SUSCRIPCION');
  if (suscripcion && (suscripcion.consults_left ?? 0) < 1) throw err('SIN_CONSULTAS');

  const kind: CitaTipo = input.kind;
  const modo: CitaModo = input.mode;
  if (kind !== 'psicologia' && kind !== 'nutricion') throw invalido();
  if (!faseActiva(kind === 'psicologia' ? 3 : 2)) throw err('FASE_NO_ACTIVA');

  const profesional = userById(input.professionalId);
  if (kind === 'psicologia' && profesional?.profile.role !== 'psicologo') throw err('PROFESIONAL_NO_VALIDO');
  if (kind === 'nutricion' && esAdmin && profesional?.profile.role !== 'nutricionista') throw err('PROFESIONAL_NO_VALIDO');
  if (kind === 'nutricion' && !esAdmin) {
    const asignada = readTable<{ patient_id: string; nutritionist_id: string | null; status: string }>(T.care)
      .some((r) => r.patient_id === me.id && r.nutritionist_id === input.professionalId && r.status === 'aceptada');
    if (!asignada) throw err('PROFESIONAL_NO_VALIDO');
  }

  // Fecha: desde mañana hasta dentro de 60 días, en Guayaquil.
  const hoy = gyeDay(ahora);
  const manana = addDays(hoy, 1);
  const tope = addDays(hoy, 60);
  if (!esFechaReal(input.date) || input.date < manana || input.date > tope) throw err('CITA_FECHA');
  if (input.slot !== 'manana' && input.slot !== 'tarde') throw invalido();
  if (modo !== 'online' && modo !== 'presencial') throw invalido();

  const pendientes = readTable<AppointmentRow>(T.appointments)
    .filter((c) => c.patient_id === me.id && c.professional_id === input.professionalId && c.status === 'pendiente').length;
  if (!esAdmin && pendientes >= 2) throw err('CITA_LIMITE');

  const mensaje = mensajeValido(input.message, 3, 1000);

  const ahoraIso = iso(ahora);
  const cita: AppointmentRow = {
    id: newId('cita'), patient_id: me.id, professional_id: input.professionalId, kind, preferred_date: input.date,
    slot: input.slot, mode: modo, status: 'pendiente', scheduled_at: null, cancelled_by: null,
    created_at: ahoraIso, updated_at: ahoraIso, subscription_id: suscripcion?.id ?? null,
  };
  // La consulta se descuenta al pedirla (también con aprobación automática).
  if (suscripcion) writeTable(T.subs, readTable<SubLite>(T.subs).map((s) => (s.id === suscripcion.id
    ? { ...s, consults_left: (s.consults_left ?? 0) - 1 }
    : s)));
  addMessage({ appointment_id: cita.id, sender_id: me.id, body: mensaje, event: 'solicitud', is_auto: false });

  if (kind === 'psicologia' && !esAdmin) {
    writeTable('users', users().map((u) => (u.id === me.id
      ? { ...u, profile: { ...u.profile, preferred_psychologist: input.professionalId } }
      : u)));
  }

  const auto = readTable<AutoRow>(T.auto).find((a) => a.user_id === input.professionalId);
  const enlace = `/citas/${cita.id}`;
  if (auto?.on && auto.reply) {
    // Aprobación automática: aprobada al instante, con la respuesta predefinida como mensaje del profesional.
    cita.status = 'aprobada';
    cita.scheduled_at = horaDe(input.date, input.slot);
    addMessage({ appointment_id: cita.id, sender_id: input.professionalId, body: auto.reply, event: 'aprobada', is_auto: true });
    notify(me.id, 'cita', 'Tu cita fue aprobada', null, enlace);
    notify(input.professionalId, 'cita', 'Cita aprobada automáticamente', null, enlace);
  } else {
    notify(input.professionalId, 'cita', 'Nueva solicitud de cita', null, enlace);
  }

  writeTable(T.appointments, [...readTable<AppointmentRow>(T.appointments), cita]);
  return cita;
}

/* ------------------------------------------------------------------ mis citas y chat */

async function listMyAppointments(): Promise<AppointmentSummary[]> {
  await wait();
  const me = requireMe();
  const mias = readTable<AppointmentRow>(T.appointments).filter((c) => c.patient_id === me.id || c.professional_id === me.id);
  return ordenar(mias.map((c) => resumen(c, me)));
}

async function getAppointment(id: string): Promise<AppointmentSummary> {
  await wait();
  const me = requireMe();
  return resumen(citaDeParticipante(id, me), me);
}

async function listAppointmentMessages(id: string): Promise<AppointmentMessage[]> {
  await wait();
  const me = requireMe();
  citaDeParticipante(id, me);
  return readTable<MessageRow>(T.messages)
    .filter((m) => m.appointment_id === id)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

async function sendAppointmentMessage(id: string, body: string): Promise<AppointmentMessage> {
  await wait();
  const me = requireMe();
  const cita = citaDeParticipante(id, me);
  if (cita.status !== 'pendiente' && cita.status !== 'aprobada') throw err('CHAT_CERRADO');
  const texto = mensajeValido(body, 1, 1000);
  const msg = addMessage({ appointment_id: id, sender_id: me.id, body: texto, event: null, is_auto: false });
  const otro = cita.patient_id === me.id ? cita.professional_id : cita.patient_id;
  notify(otro, 'cita', 'Nuevo mensaje en tu cita', null, `/citas/${id}`, true);
  return msg;
}

/* ------------------------------------------------------------------ responder, cancelar */

async function respondAppointment(id: string, approve: boolean, message: string, at?: string | null): Promise<void> {
  await wait();
  const me = requireMe();
  const cita = readTable<AppointmentRow>(T.appointments).find((c) => c.id === id);
  if (!cita || cita.professional_id !== me.id) throw err('NO_PERMITIDO');
  if (cita.status !== 'pendiente') throw err('ESTADO_INVALIDO');
  let scheduled: string | null = null;
  if (approve) {
    if (!at || Date.parse(at) <= Date.now()) throw err('CITA_FECHA');
    scheduled = iso(Date.parse(at));
  }
  const texto = mensajeValido(message, 3, 1000);
  const estado: CitaEstado = approve ? 'aprobada' : 'rechazada';
  saveAppointment({ ...cita, status: estado, scheduled_at: scheduled, updated_at: nowIso() });
  if (!approve) devolverConsulta(cita);
  addMessage({ appointment_id: id, sender_id: me.id, body: texto, event: estado, is_auto: false });
  notify(cita.patient_id, 'cita', approve ? 'Tu cita fue aprobada' : 'Tu cita fue rechazada', null, `/citas/${id}`);
}

async function cancelAppointment(id: string, message: string): Promise<void> {
  await wait();
  const me = requireMe();
  const cita = citaDeParticipante(id, me);
  const futura = cita.status === 'aprobada' && cita.scheduled_at !== null && Date.parse(cita.scheduled_at) > Date.now();
  if (cita.status !== 'pendiente' && !futura) throw err('ESTADO_INVALIDO');
  const texto = mensajeValido(message, 3, 1000);
  saveAppointment({ ...cita, status: 'cancelada', cancelled_by: me.id, updated_at: nowIso() });
  devolverConsulta(cita);
  addMessage({ appointment_id: id, sender_id: me.id, body: texto, event: 'cancelada', is_auto: false });
  const otro = cita.patient_id === me.id ? cita.professional_id : cita.patient_id;
  notify(otro, 'cita', 'Una cita fue cancelada', null, `/citas/${id}`);
}

async function pendingAppointmentsCount(): Promise<number> {
  await wait();
  const me = requireMe();
  return readTable<AppointmentRow>(T.appointments).filter((c) => c.professional_id === me.id && c.status === 'pendiente').length;
}

/* ------------------------------------------------------------------ aprobación automática */

const ROLES_CON_AUTO: Role[] = ['psicologo', 'nutricionista'];

async function getMyAutoApproval(): Promise<AutoApproval> {
  await wait();
  const me = requireMe();
  const fila = readTable<AutoRow>(T.auto).find((a) => a.user_id === me.id);
  return { on: fila?.on ?? false, reply: fila?.reply ?? null };
}

async function setMyAutoApproval(on: boolean, reply: string | null): Promise<void> {
  await wait();
  const me = requireMe();
  if (!ROLES_CON_AUTO.includes(me.profile.role)) throw err('NO_PERMITIDO');
  const texto = reply?.trim() || null;
  if (texto && (texto.length < 3 || texto.length > 500)) throw err('CITA_MENSAJE');
  if (on && !texto) throw err('CITA_MENSAJE');
  const resto = readTable<AutoRow>(T.auto).filter((a) => a.user_id !== me.id);
  writeTable(T.auto, [...resto, { user_id: me.id, on, reply: texto }]);
}

export const citasPart: Partial<Repo> = {
  listPsychologists,
  requestAppointment,
  listMyAppointments,
  getAppointment,
  listAppointmentMessages,
  sendAppointmentMessage,
  respondAppointment,
  cancelAppointment,
  pendingAppointmentsCount,
  getMyAutoApproval,
  setMyAutoApproval,
};
