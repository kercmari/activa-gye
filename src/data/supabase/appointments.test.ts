import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '../types';

const sb = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('./client', () => ({ supabase: sb }));

import { appointmentsPart } from './appointments';
import { toAppError } from './errors';

const repo = appointmentsPart as Required<typeof appointmentsPart>;

const CITA = {
  id: 'cita-1', patient_id: 'pac', professional_id: 'psi', kind: 'psicologia', preferred_date: '2026-12-10',
  slot: 'manana', mode: 'online', status: 'pendiente', scheduled_at: null, cancelled_by: null,
  created_at: '2026-12-04T10:00:00Z', updated_at: '2026-12-04T10:00:00Z',
};

beforeEach(() => {
  vi.clearAllMocks();
});

/** Respuesta de PostgREST: éxito con datos. */
const ok = (data: unknown) => sb.rpc.mockResolvedValueOnce({ data, error: null });
/** Respuesta de PostgREST: error RAISE con el código como mensaje (P0001). */
const fail = (message: string) => sb.rpc.mockResolvedValueOnce({ data: null, error: { message, code: 'P0001' } });

describe('psicólogos y citas (Supabase): argumentos de cada RPC', () => {
  it('listPsychologists llama list_psychologists sin argumentos y convierte appointments_done', async () => {
    ok([{ id: 'psi', full_name: 'Ana', avatar_url: null, specialty: 'Ansiedad', years_experience: 5, bio: null, appointments_done: '3' }]);
    const lista = await repo.listPsychologists();
    expect(sb.rpc).toHaveBeenCalledWith('list_psychologists');
    expect(lista).toEqual([{ id: 'psi', full_name: 'Ana', avatar_url: null, specialty: 'Ansiedad', years_experience: 5, bio: null, appointments_done: 3 }]);
  });

  it('listPsychologists devuelve lista vacía si la base responde null', async () => {
    ok(null);
    expect(await repo.listPsychologists()).toEqual([]);
  });

  it('requestAppointment envía los nombres p_* de la sección 6', async () => {
    ok(CITA);
    const r = await repo.requestAppointment({ professionalId: 'psi', kind: 'psicologia', date: '2026-12-10', slot: 'manana', mode: 'online', message: 'Hola, quiero una cita' });
    expect(sb.rpc).toHaveBeenCalledWith('request_appointment', {
      p_professional: 'psi', p_kind: 'psicologia', p_date: '2026-12-10', p_slot: 'manana', p_mode: 'online', p_message: 'Hola, quiero una cita',
    });
    expect(r).toEqual(CITA);
  });

  it('listMyAppointments mapea other_name, my_role, last_message_at y unread', async () => {
    ok([{ ...CITA, other_name: 'Ana', other_avatar_url: null, my_role: 'paciente', last_message_at: null, unread: '2' }]);
    const [c] = await repo.listMyAppointments();
    expect(sb.rpc).toHaveBeenCalledWith('list_my_appointments');
    expect(c).toMatchObject({ other_name: 'Ana', my_role: 'paciente', last_message_at: null, unread: 2 });
  });

  it('listMyAppointments devuelve lista vacía con null', async () => {
    ok(null);
    expect(await repo.listMyAppointments()).toEqual([]);
  });

  it('getAppointment envía p_id', async () => {
    ok({ ...CITA, other_name: 'Ana', my_role: 'profesional', last_message_at: null, unread: null });
    const c = await repo.getAppointment('cita-1');
    expect(sb.rpc).toHaveBeenCalledWith('get_appointment', { p_id: 'cita-1' });
    expect(c.unread).toBe(0);
  });

  it('listAppointmentMessages envía p_id y devuelve el hilo tal cual', async () => {
    const msg = { id: 'm1', appointment_id: 'cita-1', sender_id: 'pac', body: 'Hola', event: 'solicitud', is_auto: false, created_at: '2026-12-04T10:00:00Z' };
    ok([msg]);
    expect(await repo.listAppointmentMessages('cita-1')).toEqual([msg]);
    expect(sb.rpc).toHaveBeenCalledWith('list_appointment_messages', { p_id: 'cita-1' });
  });

  it('sendAppointmentMessage envía p_id y p_body', async () => {
    const msg = { id: 'm2', appointment_id: 'cita-1', sender_id: 'pac', body: 'Gracias', event: null, is_auto: false, created_at: 'x' };
    ok(msg);
    expect(await repo.sendAppointmentMessage('cita-1', 'Gracias')).toEqual(msg);
    expect(sb.rpc).toHaveBeenCalledWith('send_appointment_message', { p_id: 'cita-1', p_body: 'Gracias' });
  });

  it('respondAppointment aprobar envía p_at con la hora', async () => {
    ok(null);
    await repo.respondAppointment('cita-1', true, 'Te espero', '2026-12-10T14:00:00-05:00');
    expect(sb.rpc).toHaveBeenCalledWith('respond_appointment', {
      p_id: 'cita-1', p_approve: true, p_message: 'Te espero', p_at: '2026-12-10T14:00:00-05:00',
    });
  });

  it('respondAppointment rechazar envía p_at null cuando no hay hora', async () => {
    ok(null);
    await repo.respondAppointment('cita-1', false, 'Ese día no puedo');
    expect(sb.rpc).toHaveBeenCalledWith('respond_appointment', {
      p_id: 'cita-1', p_approve: false, p_message: 'Ese día no puedo', p_at: null,
    });
  });

  it('cancelAppointment envía p_id y p_message', async () => {
    ok(null);
    await repo.cancelAppointment('cita-1', 'Surgió un imprevisto');
    expect(sb.rpc).toHaveBeenCalledWith('cancel_appointment', { p_id: 'cita-1', p_message: 'Surgió un imprevisto' });
  });

  it('pendingAppointmentsCount convierte el conteo a número y 0 si viene null', async () => {
    ok('4');
    expect(await repo.pendingAppointmentsCount()).toBe(4);
    expect(sb.rpc).toHaveBeenCalledWith('pending_appointments_count');
    ok(null);
    expect(await repo.pendingAppointmentsCount()).toBe(0);
  });

  it('getMyAutoApproval llama my_auto_approval y mapea on/reply', async () => {
    ok({ on: true, reply: '¡Hola! Tu cita quedó confirmada.' });
    expect(await repo.getMyAutoApproval()).toEqual({ on: true, reply: '¡Hola! Tu cita quedó confirmada.' });
    expect(sb.rpc).toHaveBeenCalledWith('my_auto_approval');
  });

  it('getMyAutoApproval sin fila devuelve apagado y sin respuesta', async () => {
    ok(null);
    expect(await repo.getMyAutoApproval()).toEqual({ on: false, reply: null });
  });

  it('setMyAutoApproval envía p_on y p_reply', async () => {
    ok(null);
    await repo.setMyAutoApproval(true, 'Respuesta de prueba');
    expect(sb.rpc).toHaveBeenCalledWith('set_my_auto_approval', { p_on: true, p_reply: 'Respuesta de prueba' });
  });
});

describe('psicólogos y citas (Supabase): errores de la base en español', () => {
  const casos: [string, () => Promise<unknown>][] = [
    ['SIN_SUSCRIPCION', () => repo.requestAppointment({ professionalId: 'psi', kind: 'psicologia', date: '2026-12-10', slot: 'tarde', mode: 'online', message: 'Hola' })],
    ['PROFESIONAL_NO_VALIDO', () => repo.requestAppointment({ professionalId: 'x', kind: 'nutricion', date: '2026-12-10', slot: 'tarde', mode: 'online', message: 'Hola' })],
    ['FASE_NO_ACTIVA', () => repo.listMyAppointments()],
    ['CITA_FECHA', () => repo.respondAppointment('cita-1', true, 'Hola', '2020-01-01T00:00:00Z')],
    ['CITA_LIMITE', () => repo.requestAppointment({ professionalId: 'psi', kind: 'psicologia', date: '2026-12-10', slot: 'tarde', mode: 'online', message: 'Hola' })],
    ['CITA_MENSAJE', () => repo.setMyAutoApproval(true, 'no')],
    ['CHAT_CERRADO', () => repo.sendAppointmentMessage('cita-1', 'Hola')],
    ['ESTADO_INVALIDO', () => repo.cancelAppointment('cita-1', 'Adiós')],
    ['NO_PERMITIDO', () => repo.getAppointment('cita-ajena')],
  ];

  it.each(casos)('%s se traduce a AppError con mensaje en español', async (codigo, llamada) => {
    fail(codigo);
    const e = await llamada().then(() => null, (x: unknown) => x);
    expect(e).toBeInstanceOf(AppError);
    expect((e as AppError).code).toBe(codigo);
    expect((e as AppError).message).not.toBe(codigo);
    expect((e as AppError).message.length).toBeGreaterThan(10);
  });

  it('toAppError conoce los códigos nuevos (no cae en DATOS_INVALIDOS)', () => {
    for (const codigo of ['PROFESIONAL_NO_VALIDO', 'CITA_FECHA', 'CITA_LIMITE', 'CITA_MENSAJE', 'CHAT_CERRADO', 'ESTADO_INVALIDO']) {
      expect(toAppError({ message: codigo }).code).toBe(codigo);
    }
  });
});
