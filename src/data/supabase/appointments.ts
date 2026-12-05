/**
 * Psicólogos y citas con Supabase (ronda 21): vitrina, pedir cita, aprobar/rechazar, chat por cita y
 * aprobación automática. Todo va por RPC (`security definer`); nadie escribe directo en las tablas.
 * Contrato: docs/superpowers/plans/2026-12-04-ronda21-psicologos-citas.md (secciones 6 y 7).
 * Los argumentos de rpc llevan los nombres de la sección 6 (p_professional, p_kind, …).
 */
import type {
  AppointmentMessage,
  AppointmentSummary,
  Appointment,
  AutoApproval,
  Psychologist,
  Repo,
} from '../types';
import { supabase } from './client';
import { unwrap } from './errors';

/** Psicólogo de la vitrina: `appointments_done` llega como número o texto. */
interface PsychologistRow extends Omit<Psychologist, 'appointments_done'> {
  appointments_done: number | string | null;
}

function toPsychologist(r: PsychologistRow): Psychologist {
  return { ...r, appointments_done: Number(r.appointments_done ?? 0) };
}

/** Fila de cita con el otro participante (get_appointment / list_my_appointments). */
function toSummary(r: AppointmentSummary): AppointmentSummary {
  return {
    ...r,
    other_avatar_url: r.other_avatar_url ?? null,
    last_message_at: r.last_message_at ?? null,
    unread: Number(r.unread ?? 0),
  };
}

const listPsychologists = async (): Promise<Psychologist[]> => {
  const rows = unwrap(await supabase.rpc('list_psychologists')) as PsychologistRow[] | null;
  return (rows ?? []).map(toPsychologist);
};

const requestAppointment: Repo['requestAppointment'] = async (input) =>
  unwrap(
    await supabase.rpc('request_appointment', {
      p_professional: input.professionalId,
      p_kind: input.kind,
      p_date: input.date,
      p_slot: input.slot,
      p_mode: input.mode,
      p_message: input.message,
    }),
  ) as Appointment;

const listMyAppointments = async (): Promise<AppointmentSummary[]> => {
  const rows = unwrap(await supabase.rpc('list_my_appointments')) as AppointmentSummary[] | null;
  return (rows ?? []).map(toSummary);
};

const getAppointment = async (id: string): Promise<AppointmentSummary> =>
  toSummary(unwrap(await supabase.rpc('get_appointment', { p_id: id })) as AppointmentSummary);

const listAppointmentMessages = async (id: string): Promise<AppointmentMessage[]> => {
  const rows = unwrap(await supabase.rpc('list_appointment_messages', { p_id: id })) as AppointmentMessage[] | null;
  return rows ?? [];
};

const sendAppointmentMessage = async (id: string, body: string): Promise<AppointmentMessage> =>
  unwrap(await supabase.rpc('send_appointment_message', { p_id: id, p_body: body })) as AppointmentMessage;

const respondAppointment = async (id: string, approve: boolean, message: string, at?: string | null): Promise<void> => {
  unwrap(
    await supabase.rpc('respond_appointment', {
      p_id: id,
      p_approve: approve,
      p_message: message,
      p_at: at ?? null,
    }),
  );
};

const cancelAppointment = async (id: string, message: string): Promise<void> => {
  unwrap(await supabase.rpc('cancel_appointment', { p_id: id, p_message: message }));
};

const pendingAppointmentsCount = async (): Promise<number> =>
  Number(unwrap(await supabase.rpc('pending_appointments_count')) ?? 0);

const getMyAutoApproval = async (): Promise<AutoApproval> => {
  const row = unwrap(await supabase.rpc('my_auto_approval')) as { on?: boolean; reply?: string | null } | null;
  return { on: Boolean(row?.on), reply: row?.reply ?? null };
};

const setMyAutoApproval = async (on: boolean, reply: string | null): Promise<void> => {
  unwrap(await supabase.rpc('set_my_auto_approval', { p_on: on, p_reply: reply }));
};

export const appointmentsPart: Partial<Repo> = {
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
