/**
 * Consultas y solicitudes de nutricionista con Supabase (ronda 22): saldo de consultas, vitrina
 * «Tu nutricionista», pedir nutricionista con mensaje, hilo de la solicitud y «Solicitudes».
 * Todo va por RPC (`security definer`); nadie escribe directo en las tablas.
 * Contrato: docs/superpowers/plans/2026-12-05-ronda22-consultas-solicitudes.md (secciones 2 y 4).
 * Los argumentos de rpc llevan los nombres de la sección 2 (p_nutritionist, p_message, p_id, p_body, p_accept).
 * Se une a carePart (care.ts), así que no hace falta tocar index.ts.
 */
import type {
  AdminCareRequestRow,
  CareMessage,
  CareThread,
  ConsultBalance,
  MyThread,
  NutritionistCard,
  Repo,
} from '../types';
import { supabase } from './client';
import { unwrap } from './errors';

/** Lista de RPC: null o ausente → []. */
const lista = <X>(res: unknown): X[] => (res as X[] | null) ?? [];

const getMyConsultBalance = async (): Promise<ConsultBalance | null> => {
  const row = unwrap(await supabase.rpc('patient_consult_balance')) as
    | { left?: number | string | null; quota?: number | string | null; period_end?: string | null }
    | null;
  if (!row) return null;
  return {
    left: Number(row.left ?? 0),
    quota: Number(row.quota ?? 0),
    period_end: row.period_end ?? '',
  };
};

const listNutritionists = async (): Promise<NutritionistCard[]> =>
  lista<NutritionistCard>(unwrap(await supabase.rpc('list_nutritionists')));

const requestNutritionist = async (nutritionistId: string, message: string): Promise<string> =>
  unwrap(await supabase.rpc('request_nutritionist', { p_nutritionist: nutritionistId, p_message: message })) as string;

const getCareThread = async (id: string): Promise<CareThread> =>
  unwrap(await supabase.rpc('get_care_thread', { p_id: id })) as CareThread;

const listCareMessages = async (id: string): Promise<CareMessage[]> =>
  lista<CareMessage & { is_auto?: boolean | null }>(unwrap(await supabase.rpc('list_care_messages', { p_id: id })))
    .map((m) => ({ ...m, is_auto: m.is_auto ?? false }));

const sendCareMessage = async (id: string, body: string): Promise<void> => {
  unwrap(await supabase.rpc('send_care_message', { p_id: id, p_body: body }));
};

const respondCareRequest = async (id: string, accept: boolean, message: string): Promise<void> => {
  unwrap(await supabase.rpc('respond_care_request', { p_id: id, p_accept: accept, p_message: message }));
};

const listMyThreads = async (): Promise<MyThread[]> =>
  lista<MyThread>(unwrap(await supabase.rpc('list_my_threads')));

const adminListCareRequests = async (): Promise<AdminCareRequestRow[]> =>
  lista<AdminCareRequestRow>(unwrap(await supabase.rpc('admin_list_care_requests')));

const listMyCareConversations = async (): Promise<AdminCareRequestRow[]> =>
  lista<AdminCareRequestRow>(unwrap(await supabase.rpc('list_my_care_conversations')));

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
