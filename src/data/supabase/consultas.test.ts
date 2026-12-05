import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '../types';

const sb = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('./client', () => ({ supabase: sb }));

import { consultasPart } from './consultas';

const repo = consultasPart as Required<typeof consultasPart>;

beforeEach(() => {
  vi.clearAllMocks();
});

/** Respuesta de PostgREST: éxito con datos. */
const ok = (data: unknown) => sb.rpc.mockResolvedValueOnce({ data, error: null });
/** Respuesta de PostgREST: error RAISE con el código como mensaje (P0001). */
const fail = (message: string) => sb.rpc.mockResolvedValueOnce({ data: null, error: { message, code: 'P0001' } });

describe('consultas y solicitudes (Supabase): argumentos de cada RPC', () => {
  it('getMyConsultBalance llama patient_consult_balance y devuelve null sin suscripción', async () => {
    ok(null);
    expect(await repo.getMyConsultBalance()).toBeNull();
    expect(sb.rpc).toHaveBeenCalledWith('patient_consult_balance');
  });

  it('getMyConsultBalance convierte left y quota a número', async () => {
    ok({ left: '1', quota: '4', period_end: '2027-01-05T00:00:00Z' });
    expect(await repo.getMyConsultBalance()).toEqual({ left: 1, quota: 4, period_end: '2027-01-05T00:00:00Z' });
  });

  it('listNutritionists llama list_nutritionists sin argumentos y no trae correo', async () => {
    ok([{ id: 'nut', full_name: 'Ana', avatar_url: null, specialty: 'Deportiva', years_experience: 4, bio: null, has_room: true }]);
    const lista = await repo.listNutritionists();
    expect(sb.rpc).toHaveBeenCalledWith('list_nutritionists');
    expect(lista[0]).toMatchObject({ id: 'nut', has_room: true });
    expect(lista[0]).not.toHaveProperty('email');
  });

  it('listNutritionists sin datos devuelve []', async () => {
    ok(null);
    expect(await repo.listNutritionists()).toEqual([]);
  });

  it('requestNutritionist usa p_nutritionist y p_message y devuelve el id', async () => {
    ok('solicitud-1');
    expect(await repo.requestNutritionist('nut', 'Quiero bajar de peso')).toBe('solicitud-1');
    expect(sb.rpc).toHaveBeenCalledWith('request_nutritionist', { p_nutritionist: 'nut', p_message: 'Quiero bajar de peso' });
  });

  it('requestNutritionist traduce SOLICITUD_MENSAJE y NUTRI_SIN_CUPO al español', async () => {
    fail('SOLICITUD_MENSAJE');
    const e1 = await repo.requestNutritionist('nut', 'corto').catch((e: unknown) => e);
    expect(e1).toBeInstanceOf(AppError);
    expect((e1 as AppError).code).toBe('SOLICITUD_MENSAJE');
    fail('NUTRI_SIN_CUPO');
    const e2 = await repo.requestNutritionist('nut', 'Quiero bajar de peso').catch((e: unknown) => e);
    expect((e2 as AppError).message).toContain('cupo');
  });

  it('getCareThread llama get_care_thread con p_id', async () => {
    ok({ id: 's1', status: 'abierta', created_at: 'x', patient: { id: 'pac', full_name: 'P', avatar_url: null }, nutritionist: null, can_respond: false, can_write: true });
    const hilo = await repo.getCareThread('s1');
    expect(sb.rpc).toHaveBeenCalledWith('get_care_thread', { p_id: 's1' });
    expect(hilo.can_write).toBe(true);
  });

  it('listCareMessages llama list_care_messages con p_id y devuelve [] sin datos', async () => {
    ok(null);
    expect(await repo.listCareMessages('s1')).toEqual([]);
    expect(sb.rpc).toHaveBeenCalledWith('list_care_messages', { p_id: 's1' });
  });

  it('sendCareMessage usa p_id y p_body', async () => {
    ok(null);
    await repo.sendCareMessage('s1', 'Hola');
    expect(sb.rpc).toHaveBeenCalledWith('send_care_message', { p_id: 's1', p_body: 'Hola' });
  });

  it('sendCareMessage con la solicitud cerrada → CHAT_CERRADO', async () => {
    fail('CHAT_CERRADO');
    await expect(repo.sendCareMessage('s1', 'Hola')).rejects.toMatchObject({ code: 'CHAT_CERRADO' });
  });

  it('respondCareRequest usa p_id, p_accept y p_message', async () => {
    ok(null);
    await repo.respondCareRequest('s1', false, 'No puedo ahora');
    expect(sb.rpc).toHaveBeenCalledWith('respond_care_request', { p_id: 's1', p_accept: false, p_message: 'No puedo ahora' });
  });

  it('respondCareRequest traduce NUTRI_YA_ASIGNADO', async () => {
    fail('NUTRI_YA_ASIGNADO');
    await expect(repo.respondCareRequest('s1', true, 'Con gusto')).rejects.toMatchObject({ code: 'NUTRI_YA_ASIGNADO' });
  });

  it('listMyThreads llama list_my_threads y devuelve [] sin datos', async () => {
    ok(null);
    expect(await repo.listMyThreads()).toEqual([]);
    expect(sb.rpc).toHaveBeenCalledWith('list_my_threads');
  });

  it('adminListCareRequests llama admin_list_care_requests y traduce SOLO_ADMIN', async () => {
    ok([{ id: 's1', status: 'aceptada', patient_name: 'P', nutritionist_name: 'N', last_message: null, last_at: 'x' }]);
    const filas = await repo.adminListCareRequests();
    expect(sb.rpc).toHaveBeenCalledWith('admin_list_care_requests');
    expect(filas[0].status).toBe('aceptada');
    fail('SOLO_ADMIN');
    await expect(repo.adminListCareRequests()).rejects.toMatchObject({ code: 'SOLO_ADMIN' });
  });
});
