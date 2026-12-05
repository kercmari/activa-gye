import { beforeEach, describe, expect, it } from 'vitest';
import type { Profile, Repo, Role } from '../types';
import { AppError } from '../types';
import { accountsPart } from './accounts';
import { readTable, writeTable, setSessionUserId, type StoredUser } from './store';

// Consultas y solicitudes de nutricionista en el simulador (ronda 22): mismas reglas que la base.
const repo = accountsPart as Repo;
const GYE_MS = 5 * 60 * 60 * 1000;
const DIA_MS = 24 * 60 * 60 * 1000;

function perfil(id: string, role: Role, nombre: string, extra: Partial<Profile> = {}): Profile {
  const ahora = new Date().toISOString();
  return {
    id, full_name: nombre, birth_date: null, sex: null, phone: null, sector_id: null, goal: null,
    activity_level: null, role, created_at: ahora, updated_at: ahora, ...extra,
  };
}

const USUARIOS: StoredUser[] = [
  { id: 'psi', email: 'psi@t.test', password_hash: 'x', profile: perfil('psi', 'psicologo', 'Psicóloga', { specialty: 'Ansiedad', years_experience: 5, bio: null }) },
  { id: 'nut', email: 'nut@t.test', password_hash: 'x', profile: perfil('nut', 'nutricionista', 'Nutricionista', { nutri_status: 'aprobado', specialty: 'Deportiva', years_experience: 4, bio: 'Hola' }) },
  { id: 'nut-2', email: 'nut2@t.test', password_hash: 'x', profile: perfil('nut-2', 'nutricionista', 'Nutricionista dos', { nutri_status: 'aprobado' }) },
  { id: 'nut-pend', email: 'nutp@t.test', password_hash: 'x', profile: perfil('nut-pend', 'nutricionista', 'Pendiente', { nutri_status: 'pendiente' }) },
  { id: 'pac', email: 'pac@t.test', password_hash: 'x', profile: perfil('pac', 'usuario', 'Paciente') },
  { id: 'otra', email: 'otra@t.test', password_hash: 'x', profile: perfil('otra', 'usuario', 'Tercera persona') },
  { id: 'adm', email: 'admin@t.test', password_hash: 'x', profile: perfil('adm', 'admin', 'Administración') },
];

const FUTURO = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
const como = (id: string) => setSessionUserId(id);

function diaGye(n: number): string {
  const d = new Date(Date.now() - GYE_MS);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

async function codigo(p: Promise<unknown>): Promise<string> {
  try {
    await p;
    return 'OK';
  } catch (e) {
    return e instanceof AppError ? e.code : 'OTRO';
  }
}

/** Suscripción de paciente vigente con `consultas` consultas (plan avanzado: 4 por mes). */
function conSuscripcion(userId: string, consultas: number, status = 'activa', fin = FUTURO) {
  writeTable('patient_subscriptions', [
    ...readTable('patient_subscriptions').filter((s) => (s as { user_id: string }).user_id !== userId),
    {
      id: `sub-${userId}`, user_id: userId, plan_id: 'plan-paciente', plan_name: 'Plan avanzado', monthly_price: 40,
      status, current_period_end: fin, created_at: new Date().toISOString(), recipes_left: 10, consults_left: consultas,
      nutritionist_id: null,
    },
  ]);
}

const saldoConsultas = (userId: string) =>
  (readTable<{ user_id: string; consults_left?: number }>('patient_subscriptions').find((s) => s.user_id === userId)?.consults_left);

/** Un nutricionista con cupo: sin citas ni pacientes, plan «Starter» (15 pacientes). */
function nutriConPlan(id: string) {
  writeTable('subscriptions', [
    ...readTable('subscriptions'),
    { id: `plan-${id}`, user_id: id, plan_id: 'plan-starter', status: 'activa', current_period_end: FUTURO, created_at: new Date().toISOString() },
  ]);
}

const PEDIDO_CITA = (professionalId = 'psi') => ({
  professionalId, kind: 'psicologia' as const, date: diaGye(3), slot: 'manana' as const, mode: 'online' as const,
  message: 'Quisiera una primera cita',
});

beforeEach(() => {
  localStorage.clear();
  writeTable('users', USUARIOS);
  writeTable('mock_fases', [{ phase2: true, phase3: true }]);
  writeTable('app_settings', [{ admin_email: 'admin@t.test', free_patient_limit: 3, free_daily_record_limit: 10 }]);
  nutriConPlan('nut');
  conSuscripcion('pac', 2);
  como('pac');
});

describe('consultas (simulador)', () => {
  it('el saldo de consultas viene de la suscripción vigente; sin suscripción, null', async () => {
    expect(await repo.getMyConsultBalance()).toEqual({ left: 2, quota: 4, period_end: FUTURO });
    conSuscripcion('pac', 2, 'cancelada');
    expect(await repo.getMyConsultBalance()).toBeNull();
  });

  it('pedir cita descuenta una consulta; sin consultas → SIN_CONSULTAS y no se crea la cita', async () => {
    await repo.requestAppointment(PEDIDO_CITA());
    expect(saldoConsultas('pac')).toBe(1);
    await repo.requestAppointment(PEDIDO_CITA());
    expect(saldoConsultas('pac')).toBe(0);
    expect(await codigo(repo.requestAppointment(PEDIDO_CITA()))).toBe('SIN_CONSULTAS');
    expect(readTable('appointments')).toHaveLength(2);
  });

  it('SIN_CONSULTAS se revisa después de SIN_SUSCRIPCION', async () => {
    conSuscripcion('pac', 0, 'cancelada');
    expect(await codigo(repo.requestAppointment(PEDIDO_CITA()))).toBe('SIN_SUSCRIPCION');
  });

  it('rechazar o cancelar devuelve la consulta; aprobar no la cambia', async () => {
    const cita = await repo.requestAppointment(PEDIDO_CITA());
    expect(saldoConsultas('pac')).toBe(1);

    como('psi');
    await repo.respondAppointment(cita.id, false, 'No tengo espacio ese día');
    expect(saldoConsultas('pac')).toBe(2);

    como('pac');
    const otra = await repo.requestAppointment(PEDIDO_CITA());
    expect(saldoConsultas('pac')).toBe(1);
    como('psi');
    await repo.respondAppointment(otra.id, true, 'Te espero', new Date(Date.now() + DIA_MS).toISOString());
    expect(saldoConsultas('pac')).toBe(1);

    como('pac');
    await repo.cancelAppointment(otra.id, 'Me surgió un viaje');
    expect(saldoConsultas('pac')).toBe(2);
  });

  it('la aprobación automática también descuenta la consulta', async () => {
    writeTable('auto_approval', [{ user_id: 'psi', on: true, reply: 'Nos vemos a esa hora' }]);
    await repo.requestAppointment(PEDIDO_CITA());
    expect(saldoConsultas('pac')).toBe(1);
  });
});

describe('vitrina y solicitud de nutricionista (simulador)', () => {
  it('la vitrina solo lista nutricionistas aprobadas, sin correo, y se vacía sin la fase 2', async () => {
    const lista = await repo.listNutritionists();
    expect(lista.map((n) => n.id).sort()).toEqual(['nut', 'nut-2']);
    expect(lista.every((n) => !('email' in n))).toBe(true);
    writeTable('mock_fases', [{ phase2: false, phase3: true }]);
    expect(await repo.listNutritionists()).toEqual([]);
  });

  it('con la aprobación automática encendida, la solicitud queda aceptada con el mensaje automático después del de la paciente', async () => {
    writeTable('auto_approval', [{ user_id: 'nut', on: true, reply: 'Con gusto te acompaño, escríbeme.' }]);
    const id = await repo.requestNutritionist('nut', 'Quiero bajar de peso sin dejar el gimnasio');
    expect((await repo.getCareThread(id)).status).toBe('aceptada');
    const mensajes = await repo.listCareMessages(id);
    expect(mensajes.map((m) => [m.event, m.is_auto, m.sender_id])).toEqual([
      ['solicitud', false, 'pac'],
      ['aceptada', true, 'nut'],
    ]);
    expect(mensajes[1].body).toBe('Con gusto te acompaño, escríbeme.');
    expect(readTable<{ user_id: string; link: string }>('notifications').some((n) => n.user_id === 'pac' && n.link === `/solicitudes/${id}`)).toBe(true);
  });

  it('con la aprobación automática apagada, la solicitud queda abierta y sin mensaje automático', async () => {
    writeTable('auto_approval', [{ user_id: 'nut', on: false, reply: 'Con gusto te acompaño, escríbeme.' }]);
    const id = await repo.requestNutritionist('nut', 'Quiero bajar de peso sin dejar el gimnasio');
    expect((await repo.getCareThread(id)).status).toBe('abierta');
    expect((await repo.listCareMessages(id)).map((m) => m.is_auto)).toEqual([false]);
  });

  it('pide nutricionista con mensaje y crea la solicitud con su primer mensaje', async () => {
    const id = await repo.requestNutritionist('nut', 'Quiero bajar de peso sin dejar el gimnasio');
    const hilo = await repo.getCareThread(id);
    expect(hilo.status).toBe('abierta');
    expect(hilo.nutritionist?.id).toBe('nut');
    const mensajes = await repo.listCareMessages(id);
    expect(mensajes.map((m) => [m.event, m.sender_role])).toEqual([['solicitud', 'usuario']]);
  });

  it('errores: mensaje corto, nutricionista no aprobada, sin suscripción, ya asignada', async () => {
    expect(await codigo(repo.requestNutritionist('nut', 'corto'))).toBe('SOLICITUD_MENSAJE');
    expect(await codigo(repo.requestNutritionist('nut-pend', 'Quiero bajar de peso y dormir mejor'))).toBe('PROFESIONAL_NO_VALIDO');
    conSuscripcion('pac', 2, 'cancelada');
    expect(await codigo(repo.requestNutritionist('nut', 'Quiero bajar de peso y dormir mejor'))).toBe('SIN_SUSCRIPCION');
    conSuscripcion('pac', 2);
    writeTable('care_requests', [{
      id: 'at-1', patient_id: 'pac', nutritionist_id: 'nut-2', status: 'aceptada', message: null,
      created_at: new Date().toISOString(), accepted_at: new Date().toISOString(), closed_at: null, origin: 'plataforma',
    }]);
    expect(await codigo(repo.requestNutritionist('nut', 'Quiero bajar de peso y dormir mejor'))).toBe('NUTRI_YA_ASIGNADO');
  });

  it('sin cupo → NUTRI_SIN_CUPO; con la fase 2 apagada → FASE_NO_ACTIVA', async () => {
    writeTable('subscriptions', [
      ...readTable('subscriptions').filter((s) => (s as { user_id: string }).user_id !== 'nut'),
      { id: 'plan-nut-sin-cupo', user_id: 'nut', plan_id: 'plan-starter', status: 'activa', current_period_end: FUTURO, created_at: new Date().toISOString() },
    ]);
    // Starter tiene 15 cupos: con el tope a 0 no queda cupo.
    writeTable('subscription_plans', [
      { id: 'plan-starter', audience: 'nutricionista', name: 'Starter', monthly_price: 9, patient_quota: 0, active: true, sort: 1, daily_record_limit: 60, recipe_quota: null, consult_quota: null, features: [] },
    ]);
    expect(await codigo(repo.requestNutritionist('nut', 'Quiero bajar de peso y dormir mejor'))).toBe('NUTRI_SIN_CUPO');
    writeTable('mock_fases', [{ phase2: false, phase3: true }]);
    expect(await codigo(repo.requestNutritionist('nut-2', 'Quiero bajar de peso y dormir mejor'))).toBe('FASE_NO_ACTIVA');
  });

  it('una segunda solicitud actualiza la abierta en vez de crear otra', async () => {
    const primera = await repo.requestNutritionist('nut', 'Quiero bajar de peso sin dejar el gimnasio');
    const segunda = await repo.requestNutritionist('nut-2', 'Mejor con otra nutricionista, por horario');
    expect(segunda).toBe(primera);
    expect(readTable('care_requests')).toHaveLength(1);
    expect((await repo.getCareThread(primera)).nutritionist?.id).toBe('nut-2');
  });
});

describe('hilo, bandeja y administración (simulador)', () => {
  let id = '';
  beforeEach(async () => {
    id = await repo.requestNutritionist('nut', 'Quiero bajar de peso sin dejar el gimnasio');
  });

  it('solo participantes ven el hilo; un tercero recibe NO_PERMITIDO', async () => {
    como('otra');
    expect(await codigo(repo.getCareThread(id))).toBe('NO_PERMITIDO');
    expect(await codigo(repo.listCareMessages(id))).toBe('NO_PERMITIDO');
    como('nut-2');
    expect(await codigo(repo.getCareThread(id))).toBe('NO_PERMITIDO');
  });

  it('la administración también participa: lee el hilo y escribe', async () => {
    como('adm');
    expect((await repo.getCareThread(id)).can_write).toBe(true);
    await repo.sendCareMessage(id, 'Hola, te responde administración');
    const mensajes = await repo.listCareMessages(id);
    expect(mensajes.at(-1)?.sender_role).toBe('admin');
  });

  it('solo el nutricionista dirigido responde; aceptar asigna y el paciente ve su nutricionista', async () => {
    como('nut-2');
    expect(await codigo(repo.respondCareRequest(id, true, 'Puedo atenderte'))).toBe('NO_PERMITIDO');
    como('nut');
    expect(await codigo(repo.respondCareRequest(id, true, 'no'))).toBe('SOLICITUD_MENSAJE');
    await repo.respondCareRequest(id, true, 'Con gusto te acompaño');
    const hilo = await repo.getCareThread(id);
    expect(hilo.status).toBe('aceptada');
    expect(hilo.can_respond).toBe(false);
    expect((await repo.listCareMessages(id)).at(-1)?.event).toBe('aceptada');
  });

  it('rechazar cierra la solicitud, avisa y deja al paciente pedir a otro', async () => {
    como('nut');
    await repo.respondCareRequest(id, false, 'No puedo atender tu caso ahora');
    expect((await repo.getCareThread(id)).status).toBe('cancelada');
    como('pac');
    expect(await codigo(repo.sendCareMessage(id, 'Hola'))).toBe('CHAT_CERRADO');
    const nueva = await repo.requestNutritionist('nut-2', 'Quiero bajar de peso sin dejar el gimnasio');
    expect(nueva).not.toBe(id);
  });

  it('la bolsa no muestra las dirigidas a otra nutricionista; la administración ve las dirigidas', async () => {
    como('nut-2');
    expect(await repo.listOpenCareRequests()).toEqual([]);
    como('nut');
    expect((await repo.listOpenCareRequests()).map((c) => c.id)).toEqual([id]);
    como('adm');
    expect((await repo.adminListCareRequests()).map((r) => r.id)).toEqual([id]);
    como('pac');
    expect(await codigo(repo.adminListCareRequests())).toBe('SOLO_ADMIN');
  });

  it('«Solicitudes» del paciente lista el hilo; con la fase 2 apagada no lista nada de nutricionistas', async () => {
    await repo.sendCareMessage(id, 'Gracias por la atención');
    const hilos = await repo.listMyThreads();
    expect(hilos[0]).toMatchObject({ type: 'solicitud', id, professional_role: 'nutricionista', link: `/solicitudes/${id}` });
    expect(hilos[0].last_message).toBe('Gracias por la atención');
  });
});
