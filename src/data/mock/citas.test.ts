import { beforeEach, describe, expect, it } from 'vitest';
import type { Profile, Repo, Role } from '../types';
import { AppError } from '../types';
import { accountsPart } from './accounts';
import { readTable, writeTable, setSessionUserId, type StoredUser } from './store';

// Psicólogos y citas en el simulador: mismas reglas que las RPC de la base.
const repo = accountsPart as Repo;
const GYE_MS = 5 * 60 * 60 * 1000;
const DIA = 24 * 60 * 60 * 1000;

function perfil(id: string, role: Role, nombre: string, extra: Partial<Profile> = {}): Profile {
  const ahora = new Date().toISOString();
  return {
    id, full_name: nombre, birth_date: null, sex: null, phone: null, sector_id: null, goal: null,
    activity_level: null, role, created_at: ahora, updated_at: ahora, ...extra,
  };
}

const USUARIOS: StoredUser[] = [
  { id: 'psi', email: 'psi@t.test', password_hash: 'x', profile: perfil('psi', 'psicologo', 'Psicóloga', { specialty: 'Ansiedad', years_experience: 5, bio: null }) },
  { id: 'psi-2', email: 'psi2@t.test', password_hash: 'x', profile: perfil('psi-2', 'psicologo', 'Psicólogo dos', { specialty: 'Duelo', years_experience: 2, bio: null }) },
  { id: 'pac', email: 'pac@t.test', password_hash: 'x', profile: perfil('pac', 'usuario', 'Paciente') },
  { id: 'pac-2', email: 'pac2@t.test', password_hash: 'x', profile: perfil('pac-2', 'usuario', 'Paciente sin plan') },
  { id: 'otra', email: 'otra@t.test', password_hash: 'x', profile: perfil('otra', 'usuario', 'Tercera persona') },
  { id: 'adm', email: 'admin@t.test', password_hash: 'x', profile: perfil('adm', 'admin', 'Administración') },
];

const FUTURO = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

/** Día 'AAAA-MM-DD' en Guayaquil, `n` días desde hoy. */
function diaGye(n: number): string {
  const d = new Date(Date.now() - GYE_MS);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const como = (id: string) => setSessionUserId(id);

async function codigo(p: Promise<unknown>): Promise<string | null> {
  try {
    await p;
    return null;
  } catch (e) {
    return e instanceof AppError ? e.code : 'OTRO';
  }
}

function conSuscripcion(userId: string, status = 'activa', fin: string = FUTURO) {
  writeTable('patient_subscriptions', [
    ...readTable('patient_subscriptions'),
    { id: `sub-${userId}`, user_id: userId, plan_id: 'plan-starter', status, current_period_end: fin, created_at: new Date().toISOString(), recipes_left: 0, consults_left: 10 },
  ]);
}

const PEDIDO = (professionalId = 'psi', extra: Partial<{ date: string; slot: 'manana' | 'tarde'; mode: 'online' | 'presencial'; message: string; kind: 'psicologia' | 'nutricion' }> = {}) => ({
  professionalId, kind: 'psicologia' as const, date: diaGye(3), slot: 'manana' as const, mode: 'online' as const, message: 'Quisiera una primera cita', ...extra,
});

beforeEach(() => {
  localStorage.clear();
  writeTable('users', USUARIOS);
  writeTable('mock_fases', [{ phase2: false, phase3: true }]);
  conSuscripcion('pac');
  como('pac');
});

describe('vitrina de psicólogos (simulador)', () => {
  it('sin la fase 3 la vitrina queda vacía', async () => {
    writeTable('mock_fases', [{ phase3: false }]);
    expect(await repo.listPsychologists()).toEqual([]);
  });

  it('con la fase 3 lista a los psicólogos, sin correo ni datos privados', async () => {
    const lista = await repo.listPsychologists();
    expect(lista.map((p) => p.id).sort()).toEqual(['psi', 'psi-2']);
    expect(lista[0]).toMatchObject({ full_name: 'Psicóloga', specialty: 'Ansiedad', years_experience: 5, appointments_done: 0 });
    expect(Object.keys(lista[0])).not.toContain('email');
  });

  it('appointments_done cuenta solo citas aprobadas que ya pasaron', async () => {
    writeTable('appointments', [
      { id: 'a', patient_id: 'pac', professional_id: 'psi', status: 'aprobada', scheduled_at: '2020-01-02T14:00:00-05:00' },
      { id: 'b', patient_id: 'pac', professional_id: 'psi', status: 'aprobada', scheduled_at: '2099-01-02T14:00:00-05:00' },
      { id: 'c', patient_id: 'pac', professional_id: 'psi', status: 'pendiente', scheduled_at: null },
    ]);
    const psi = (await repo.listPsychologists()).find((p) => p.id === 'psi');
    expect(psi?.appointments_done).toBe(1);
  });
});

describe('pedir cita (simulador)', () => {
  it('pide la cita, guarda el primer mensaje y el psicólogo preferido', async () => {
    const cita = await repo.requestAppointment(PEDIDO());
    expect(cita).toMatchObject({ patient_id: 'pac', professional_id: 'psi', kind: 'psicologia', status: 'pendiente', scheduled_at: null });
    const hilo = await repo.listAppointmentMessages(cita.id);
    expect(hilo).toHaveLength(1);
    expect(hilo[0]).toMatchObject({ event: 'solicitud', is_auto: false, body: 'Quisiera una primera cita' });
    const yo = readTable<StoredUser>('users').find((u) => u.id === 'pac');
    expect(yo?.profile.preferred_psychologist).toBe('psi');
  });

  it('sin suscripción activa → SIN_SUSCRIPCION', async () => {
    como('pac-2');
    expect(await codigo(repo.requestAppointment(PEDIDO()))).toBe('SIN_SUSCRIPCION');
  });

  it('suscripción vencida no cuenta → SIN_SUSCRIPCION', async () => {
    writeTable('patient_subscriptions', []);
    conSuscripcion('pac', 'activa', new Date(Date.now() - 1000).toISOString());
    expect(await codigo(repo.requestAppointment(PEDIDO()))).toBe('SIN_SUSCRIPCION');
  });

  it('un psicólogo no pide citas → NO_PERMITIDO', async () => {
    como('psi');
    expect(await codigo(repo.requestAppointment(PEDIDO()))).toBe('NO_PERMITIDO');
  });

  it('con la fase 3 apagada → FASE_NO_ACTIVA', async () => {
    writeTable('mock_fases', [{ phase3: false }]);
    expect(await codigo(repo.requestAppointment(PEDIDO()))).toBe('FASE_NO_ACTIVA');
  });

  it('el profesional debe ser psicólogo → PROFESIONAL_NO_VALIDO', async () => {
    expect(await codigo(repo.requestAppointment(PEDIDO('otra')))).toBe('PROFESIONAL_NO_VALIDO');
  });

  it('nutrición exige ser su nutricionista asignada → PROFESIONAL_NO_VALIDO', async () => {
    writeTable('mock_fases', [{ phase2: true, phase3: true }]);
    writeTable('users', [...USUARIOS, { id: 'nut', email: 'nut@t.test', password_hash: 'x', profile: perfil('nut', 'nutricionista', 'Nutri') }]);
    expect(await codigo(repo.requestAppointment(PEDIDO('nut', { kind: 'nutricion' })))).toBe('PROFESIONAL_NO_VALIDO');
    writeTable('care_requests', [{ id: 'c1', patient_id: 'pac', nutritionist_id: 'nut', status: 'aceptada' }]);
    const cita = await repo.requestAppointment(PEDIDO('nut', { kind: 'nutricion' }));
    expect(cita.kind).toBe('nutricion');
  });

  it('fecha fuera de mañana..60 días → CITA_FECHA', async () => {
    expect(await codigo(repo.requestAppointment(PEDIDO('psi', { date: diaGye(0) })))).toBe('CITA_FECHA');
    expect(await codigo(repo.requestAppointment(PEDIDO('psi', { date: diaGye(61) })))).toBe('CITA_FECHA');
    expect(await codigo(repo.requestAppointment(PEDIDO('psi', { date: '2026-02-30' })))).toBe('CITA_FECHA');
    expect(await codigo(repo.requestAppointment(PEDIDO('psi', { date: diaGye(1) })))).toBeNull();
    expect(await codigo(repo.requestAppointment(PEDIDO('psi', { date: diaGye(60) })))).toBeNull();
  });

  it('mensaje fuera de 3..1000 caracteres → CITA_MENSAJE', async () => {
    expect(await codigo(repo.requestAppointment(PEDIDO('psi', { message: 'ab' })))).toBe('CITA_MENSAJE');
    expect(await codigo(repo.requestAppointment(PEDIDO('psi', { message: 'a'.repeat(1001) })))).toBe('CITA_MENSAJE');
  });

  it('como máximo 2 pendientes por paciente y profesional → CITA_LIMITE', async () => {
    await repo.requestAppointment(PEDIDO());
    await repo.requestAppointment(PEDIDO());
    expect(await codigo(repo.requestAppointment(PEDIDO()))).toBe('CITA_LIMITE');
    // Con otro profesional sigue permitido.
    await expect(repo.requestAppointment(PEDIDO('psi-2'))).resolves.toMatchObject({ professional_id: 'psi-2' });
  });
});

describe('aprobación automática (simulador)', () => {
  it('activa con respuesta: la cita queda aprobada a las 09:00 con el mensaje is_auto', async () => {
    como('psi');
    await repo.setMyAutoApproval(true, '¡Hola! Tu cita quedó confirmada.');
    como('pac');
    const cita = await repo.requestAppointment(PEDIDO('psi', { slot: 'manana', date: diaGye(3) }));
    expect(cita.status).toBe('aprobada');
    expect(cita.scheduled_at).toBe(`${diaGye(3)}T09:00:00-05:00`);
    const hilo = await repo.listAppointmentMessages(cita.id);
    expect(hilo).toHaveLength(2);
    expect(hilo[1]).toMatchObject({ event: 'aprobada', is_auto: true, body: '¡Hola! Tu cita quedó confirmada.', sender_id: 'psi' });
    const avisos = readTable<{ user_id: string; title: string }>('notifications');
    expect(avisos.some((a) => a.user_id === 'pac' && a.title === 'Tu cita fue aprobada')).toBe(true);
    expect(avisos.some((a) => a.user_id === 'psi' && a.title === 'Cita aprobada automáticamente')).toBe(true);
  });

  it('la tarde es a las 15:00 en Guayaquil', async () => {
    como('psi');
    await repo.setMyAutoApproval(true, 'Te confirmo la cita de la tarde.');
    como('pac');
    const cita = await repo.requestAppointment(PEDIDO('psi', { slot: 'tarde', date: diaGye(5) }));
    expect(cita.scheduled_at).toBe(`${diaGye(5)}T15:00:00-05:00`);
  });

  it('sin aprobación automática, la cita queda pendiente', async () => {
    const cita = await repo.requestAppointment(PEDIDO());
    expect(cita.status).toBe('pendiente');
  });

  it('activarla sin respuesta, o con respuesta fuera de 3..500 → CITA_MENSAJE', async () => {
    como('psi');
    expect(await codigo(repo.setMyAutoApproval(true, null))).toBe('CITA_MENSAJE');
    expect(await codigo(repo.setMyAutoApproval(true, '  '))).toBe('CITA_MENSAJE');
    expect(await codigo(repo.setMyAutoApproval(true, 'a'.repeat(501)))).toBe('CITA_MENSAJE');
  });

  it('guarda y devuelve el estado; un usuario sin rol profesional → NO_PERMITIDO', async () => {
    como('psi');
    await repo.setMyAutoApproval(true, 'Respuesta de prueba');
    expect(await repo.getMyAutoApproval()).toEqual({ on: true, reply: 'Respuesta de prueba' });
    await repo.setMyAutoApproval(false, null);
    expect(await repo.getMyAutoApproval()).toEqual({ on: false, reply: null });
    como('pac');
    expect(await codigo(repo.setMyAutoApproval(true, 'Respuesta de prueba'))).toBe('NO_PERMITIDO');
  });
});

describe('responder, chat y cancelar (simulador)', () => {
  it('rechazar exige mensaje y deja el chat cerrado', async () => {
    const cita = await repo.requestAppointment(PEDIDO());
    como('psi');
    expect(await codigo(repo.respondAppointment(cita.id, false, 'no'))).toBe('CITA_MENSAJE');
    await repo.respondAppointment(cita.id, false, 'Ese día no tengo espacio.');
    como('pac');
    expect((await repo.getAppointment(cita.id)).status).toBe('rechazada');
    expect(await codigo(repo.sendAppointmentMessage(cita.id, 'Hola'))).toBe('CHAT_CERRADO');
  });

  it('aprobar exige una hora futura (CITA_FECHA) y guarda scheduled_at', async () => {
    const cita = await repo.requestAppointment(PEDIDO());
    como('psi');
    expect(await codigo(repo.respondAppointment(cita.id, true, 'Te espero', '2020-01-01T10:00:00-05:00'))).toBe('CITA_FECHA');
    const hora = new Date(Date.now() + 2 * DIA).toISOString();
    await repo.respondAppointment(cita.id, true, 'Te espero a esa hora', hora);
    como('pac');
    const resumen = await repo.getAppointment(cita.id);
    expect(resumen).toMatchObject({ status: 'aprobada', scheduled_at: hora, my_role: 'paciente' });
  });

  it('solo el profesional responde; una cita ya respondida → ESTADO_INVALIDO', async () => {
    const cita = await repo.requestAppointment(PEDIDO());
    como('pac');
    expect(await codigo(repo.respondAppointment(cita.id, false, 'Soy yo'))).toBe('NO_PERMITIDO');
    como('psi');
    await repo.respondAppointment(cita.id, false, 'Ese día no puedo.');
    expect(await codigo(repo.respondAppointment(cita.id, false, 'De nuevo.'))).toBe('ESTADO_INVALIDO');
  });

  it('chat: paciente y profesional escriben; un tercero no ve la cita ni el hilo', async () => {
    const cita = await repo.requestAppointment(PEDIDO());
    como('psi');
    await repo.respondAppointment(cita.id, true, 'Te espero, confirmada.', new Date(Date.now() + DIA).toISOString());
    como('pac');
    await repo.sendAppointmentMessage(cita.id, 'Gracias, nos vemos');
    como('psi');
    const hilo = await repo.listAppointmentMessages(cita.id);
    expect(hilo.map((m) => m.event)).toEqual(['solicitud', 'aprobada', null]);
    como('otra');
    expect(await codigo(repo.getAppointment(cita.id))).toBe('NO_PERMITIDO');
    expect(await codigo(repo.listAppointmentMessages(cita.id))).toBe('NO_PERMITIDO');
    expect(await codigo(repo.sendAppointmentMessage(cita.id, 'Hola'))).toBe('NO_PERMITIDO');
  });

  it('un tercero no ve la cita ni en «Mis citas»', async () => {
    await repo.requestAppointment(PEDIDO());
    como('otra');
    expect(await repo.listMyAppointments()).toEqual([]);
  });

  it('avisos sin duplicar: varios mensajes sin leer dejan un solo aviso al otro', async () => {
    const cita = await repo.requestAppointment(PEDIDO());
    // El aviso de la solicitud queda sin leer: con él, el chat no agrega otro aviso del mismo enlace.
    expect(await codigo(repo.sendAppointmentMessage(cita.id, 'Mensaje con aviso pendiente'))).toBeNull();
    const sinLeer = () => readTable<{ user_id: string; title: string; link: string; read_at: string | null }>('notifications')
      .filter((n) => n.user_id === 'psi' && n.link === `/citas/${cita.id}` && n.title === 'Nuevo mensaje en tu cita');
    expect(sinLeer()).toHaveLength(0);

    // Psicóloga lee sus avisos: el siguiente mensaje sí llega como aviso, y el segundo no se duplica.
    writeTable('notifications', readTable<{ read_at: string | null }>('notifications').map((n) => ({ ...n, read_at: new Date().toISOString() })));
    await repo.sendAppointmentMessage(cita.id, 'Primer mensaje');
    await repo.sendAppointmentMessage(cita.id, 'Segundo mensaje');
    expect(sinLeer()).toHaveLength(1);
    expect(sinLeer()[0].user_id).toBe('psi');
  });

  it('cancelar: solo participantes; cierra el chat y avisa al otro', async () => {
    const cita = await repo.requestAppointment(PEDIDO());
    como('otra');
    expect(await codigo(repo.cancelAppointment(cita.id, 'No es mía'))).toBe('NO_PERMITIDO');
    como('pac');
    await repo.cancelAppointment(cita.id, 'Ya no la necesito');
    const resumen = await repo.getAppointment(cita.id);
    expect(resumen).toMatchObject({ status: 'cancelada', cancelled_by: 'pac' });
    expect(await codigo(repo.sendAppointmentMessage(cita.id, 'Hola'))).toBe('CHAT_CERRADO');
    expect(readTable<{ user_id: string }>('notifications').some((n) => n.user_id === 'psi')).toBe(true);
  });

  it('pendingAppointmentsCount cuenta las pendientes donde soy el profesional', async () => {
    await repo.requestAppointment(PEDIDO());
    await repo.requestAppointment(PEDIDO('psi-2'));
    como('psi');
    expect(await repo.pendingAppointmentsCount()).toBe(1);
  });

  it('«Mis citas» pone primero las pendientes', async () => {
    const aprobada = await repo.requestAppointment(PEDIDO('psi-2'));
    como('psi-2');
    await repo.respondAppointment(aprobada.id, true, 'Confirmada, te espero.', new Date(Date.now() + DIA).toISOString());
    como('pac');
    await repo.requestAppointment(PEDIDO('psi'));
    const mias = await repo.listMyAppointments();
    expect(mias[0].status).toBe('pendiente');
    expect(mias[0].other_name).toBe('Psicóloga');
  });
});

