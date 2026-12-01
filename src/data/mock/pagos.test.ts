import { beforeEach, describe, expect, it } from 'vitest';
import type { CareRequest, Invoice, Profile, Repo, Role } from '../types';
import { AppError } from '../types';
import { accountsPart } from './accounts';
import { readTable, writeTable, setSessionUserId, type StoredUser } from './store';
import { COMPROBANTE_MAX } from '../../lib/comprobante';

// Pagos con planes, nutricionista elegido y comprobante (simulador).
const repo = accountsPart as Repo;
const PASADO = '2026-11-01T10:00:00.000Z';

function perfil(id: string, role: Role, nombre: string): Profile {
  const ahora = new Date().toISOString();
  return {
    id, full_name: nombre, birth_date: null, sex: null, phone: null, sector_id: null, goal: null,
    activity_level: null, role, created_at: ahora, updated_at: ahora,
  };
}

const USUARIOS: StoredUser[] = [
  { id: 'adm', email: 'admin@t.test', password_hash: 'x', profile: perfil('adm', 'admin', 'Administración') },
  { id: 'nut', email: 'nut@t.test', password_hash: 'x', profile: perfil('nut', 'nutricionista', 'Nutri con cupo') },
  { id: 'nut-lleno', email: 'lleno@t.test', password_hash: 'x', profile: perfil('nut-lleno', 'nutricionista', 'Nutri llena') },
  { id: 'pac', email: 'pac@t.test', password_hash: 'x', profile: perfil('pac', 'usuario', 'Paciente') },
  { id: 'pac2', email: 'pac2@t.test', password_hash: 'x', profile: perfil('pac2', 'usuario', 'Paciente dos') },
];

const como = (id: string) => setSessionUserId(id);

/** Tres pacientes aceptados: con el plan gratis (cupo 3) la nutricionista queda llena. */
function llenarCupo(nutriId: string): void {
  const filas = ['x1', 'x2', 'x3'].map((p, i) => ({
    id: `c-${nutriId}-${i}`, patient_id: `${p}-${nutriId}`, nutritionist_id: nutriId, status: 'aceptada',
    message: null, created_at: PASADO, accepted_at: PASADO, closed_at: null, origin: 'plataforma',
  }));
  writeTable('care_requests', [...readTable<CareRequest>('care_requests'), ...(filas as CareRequest[])]);
}

async function codigo(p: Promise<unknown>): Promise<string> {
  try {
    await p;
    return 'OK';
  } catch (e) {
    return e instanceof AppError ? e.code : `NO_APP_ERROR: ${String(e)}`;
  }
}

const archivo = (type: string, size = 1024, nombre = 'comprobante') =>
  new File([new Uint8Array(size)], nombre, { type });

/** Elige plan avanzado y devuelve la factura pendiente. */
async function elegirPlan(nutriId: string | null): Promise<Invoice> {
  como('pac');
  const planes = await repo.listPatientPlans();
  return repo.choosePatientPlan(planes[1].id, nutriId);
}

/** Paciente sube un comprobante válido e informa el número. */
async function informar(factura: Invoice): Promise<string> {
  como('pac');
  const ruta = await repo.uploadReceipt(factura.id, archivo('application/pdf'));
  await repo.reportSubscriptionReceipt(factura.id, 'TRX-2026-0001', ruta);
  return ruta;
}

beforeEach(() => {
  localStorage.clear();
  writeTable('users', USUARIOS);
  writeTable('mock_fases', [{ phase2: true }]);
  llenarCupo('nut-lleno');
});

describe('nutricionistas con cupo', () => {
  it('lista solo a la nutricionista con cupo libre', async () => {
    como('pac');
    const lista = await repo.listAvailableNutritionists();
    expect(lista.map((n) => n.id)).toEqual(['nut']);
    expect(lista[0]).toMatchObject({ full_name: 'Nutri con cupo', free_slots: 3, avatar_url: null });
  });

  it('elegir una nutricionista llena → NUTRI_NO_DISPONIBLE', async () => {
    expect(await codigo(elegirPlan('nut-lleno'))).toBe('NUTRI_NO_DISPONIBLE');
  });

  it('elegir a un usuario que no es nutricionista → NUTRI_NO_DISPONIBLE', async () => {
    expect(await codigo(elegirPlan('pac2'))).toBe('NUTRI_NO_DISPONIBLE');
  });

  it('elegir nutricionista con cupo guarda el elegido en la suscripción pendiente', async () => {
    await elegirPlan('nut');
    como('pac');
    const sub = await repo.getMyPatientSubscription();
    expect(sub?.status).toBe('pendiente');
    expect(sub).toMatchObject({ nutritionist_id: 'nut', nutritionist_name: 'Nutri con cupo' });
  });

  it('sin nutricionista (VITGO asigna) la deja en null', async () => {
    await elegirPlan(null);
    como('pac');
    expect(await repo.getMyPatientSubscription()).toMatchObject({ nutritionist_id: null, nutritionist_name: null });
  });
});

describe('comprobante', () => {
  it('rechaza un tipo no permitido sin guardar nada', async () => {
    const factura = await elegirPlan(null);
    como('pac');
    expect(await codigo(repo.uploadReceipt(factura.id, archivo('text/plain')))).toBe('COMPROBANTE_TIPO');
  });

  it('rechaza más de 5 MB', async () => {
    const factura = await elegirPlan(null);
    como('pac');
    expect(await codigo(repo.uploadReceipt(factura.id, archivo('image/png', COMPROBANTE_MAX + 1)))).toBe('COMPROBANTE_GRANDE');
  });

  it('sube en la carpeta propia y devuelve la ruta con la extensión del tipo', async () => {
    const factura = await elegirPlan(null);
    como('pac');
    expect(await repo.uploadReceipt(factura.id, archivo('image/webp'))).toBe(`pac/${factura.id}.webp`);
  });

  it('informar con ruta ajena → COMPROBANTE_RUTA', async () => {
    const factura = await elegirPlan(null);
    como('pac');
    expect(await codigo(repo.reportSubscriptionReceipt(factura.id, 'TRX-2026', `pac2/${factura.id}.pdf`))).toBe('COMPROBANTE_RUTA');
  });

  it('informar con número corto → COMPROBANTE_NUMERO', async () => {
    const factura = await elegirPlan(null);
    como('pac');
    expect(await codigo(repo.reportSubscriptionReceipt(factura.id, '12', `pac/${factura.id}.pdf`))).toBe('COMPROBANTE_NUMERO');
  });

  it('informar deja la factura reportada con número y ruta', async () => {
    const factura = await elegirPlan(null);
    const ruta = await informar(factura);
    como('adm');
    const admin = (await repo.adminSubscriptionsOverview()).pending.find((f) => f.invoice_id === factura.id);
    expect(admin).toMatchObject({ invoice_status: 'reportada', payment_reference: 'TRX-2026-0001', receipt_path: ruta });
  });

  it('un paciente no puede informar la factura de otro', async () => {
    const factura = await elegirPlan(null);
    como('pac2');
    expect(await codigo(repo.reportSubscriptionReceipt(factura.id, 'TRX-2026', `pac2/${factura.id}.pdf`))).toBe('NO_PERMITIDO');
  });

  it('solo el dueño o el admin obtiene el enlace; la nutricionista no', async () => {
    const factura = await elegirPlan(null);
    const ruta = await informar(factura);
    como('pac2');
    expect(await codigo(repo.getReceiptUrl(ruta))).toBe('NO_PERMITIDO');
    como('nut');
    expect(await codigo(repo.getReceiptUrl(ruta))).toBe('NO_PERMITIDO');
  });
});

describe('aprobación con nutricionista elegida', () => {
  it('asigna a la elegida y deja una sola aceptada', async () => {
    const factura = await elegirPlan('nut');
    await informar(factura);
    como('adm');
    await repo.markInvoicePaid(factura.id);

    como('pac');
    const filas = readTable<CareRequest>('care_requests').filter((c) => c.patient_id === 'pac');
    expect(filas.filter((c) => c.status === 'aceptada')).toEqual([
      expect.objectContaining({ nutritionist_id: 'nut', status: 'aceptada' }),
    ]);
    expect(filas.filter((c) => c.status === 'abierta')).toHaveLength(0);
  });

  it('sin nutricionista elegida deja una solicitud abierta', async () => {
    const factura = await elegirPlan(null);
    await informar(factura);
    como('adm');
    await repo.markInvoicePaid(factura.id);

    const filas = readTable<CareRequest>('care_requests').filter((c) => c.patient_id === 'pac');
    expect(filas).toEqual([expect.objectContaining({ status: 'abierta', nutritionist_id: null })]);
  });

  it('si la elegida ya no tiene cupo al aprobar, queda una solicitud abierta', async () => {
    const factura = await elegirPlan('nut');
    await informar(factura);
    llenarCupo('nut');
    como('adm');
    await repo.markInvoicePaid(factura.id);

    const filas = readTable<CareRequest>('care_requests').filter((c) => c.patient_id === 'pac');
    expect(filas).toEqual([expect.objectContaining({ status: 'abierta', nutritionist_id: null })]);
  });

  it('el admin ve el nombre de la nutricionista elegida y el comprobante', async () => {
    const factura = await elegirPlan('nut');
    const ruta = await informar(factura);
    como('adm');
    const fila = (await repo.adminSubscriptionsOverview()).pending.find((f) => f.invoice_id === factura.id);
    expect(fila).toMatchObject({ nutritionist_name: 'Nutri con cupo', receipt_path: ruta });
  });
});

describe('fase 2 apagada', () => {
  beforeEach(() => {
    writeTable('mock_fases', [{ phase2: false }]);
  });

  it('elegir plan → FASE_NO_ACTIVA', async () => {
    expect(await codigo(elegirPlan(null))).toBe('FASE_NO_ACTIVA');
  });

  it('listar nutricionistas → FASE_NO_ACTIVA', async () => {
    como('pac');
    expect(await codigo(repo.listAvailableNutritionists())).toBe('FASE_NO_ACTIVA');
  });
});

describe('concepto de la factura', () => {
  it('es «<plan> – 1 mes»', async () => {
    const factura = await elegirPlan(null);
    expect(factura).toMatchObject({ concept: 'Plan avanzado – 1 mes', amount: 40 });
  });
});

describe('nombre de la nutricionista en una suscripción activa', () => {
  it('activa con la solicitud aceptada muestra a esa nutricionista', async () => {
    const factura = await elegirPlan('nut');
    await informar(factura);
    como('adm');
    await repo.markInvoicePaid(factura.id);

    como('pac');
    expect(await repo.getMyPatientSubscription()).toMatchObject({
      status: 'activa', nutritionist_id: 'nut', nutritionist_name: 'Nutri con cupo',
    });
  });

  it('activa sin solicitud aceptada muestra null («por asignar»)', async () => {
    const factura = await elegirPlan(null);
    await informar(factura);
    como('adm');
    await repo.markInvoicePaid(factura.id);

    como('pac');
    expect(await repo.getMyPatientSubscription()).toMatchObject({
      status: 'activa', nutritionist_id: null, nutritionist_name: null,
    });
  });

  it('pendiente muestra la nutricionista elegida', async () => {
    await elegirPlan('nut');
    como('pac');
    expect(await repo.getMyPatientSubscription()).toMatchObject({ status: 'pendiente', nutritionist_name: 'Nutri con cupo' });
  });

  it('tras la bolsa, la que acepta aparece como su nutricionista', async () => {
    const factura = await elegirPlan(null);
    await informar(factura);
    como('adm');
    await repo.markInvoicePaid(factura.id);

    como('pac');
    const abierta = readTable<CareRequest>('care_requests').find((c) => c.patient_id === 'pac' && c.status === 'abierta');
    como('nut');
    await repo.acceptCareRequest(abierta!.id);

    como('pac');
    expect(await repo.getMyPatientSubscription()).toMatchObject({ nutritionist_id: 'nut', nutritionist_name: 'Nutri con cupo' });
  });
});

describe('al aprobar sin cupo', () => {
  it('la suscripción queda sin nutricionista', async () => {
    const factura = await elegirPlan('nut');
    await informar(factura);
    llenarCupo('nut');
    como('adm');
    await repo.markInvoicePaid(factura.id);

    como('pac');
    expect(await repo.getMyPatientSubscription()).toMatchObject({
      status: 'activa', nutritionist_id: null, nutritionist_name: null,
    });
  });
});

describe('renovar con la propia nutricionista aunque esté llena', () => {
  beforeEach(() => {
    // nut-lleno tiene 3 pacientes en total, y 'pac' es una de ellas: sin 'pac' tiene 1 cupo libre.
    writeTable('care_requests', [
      { id: 'propia', patient_id: 'pac', nutritionist_id: 'nut-lleno', status: 'aceptada', message: null,
        created_at: PASADO, accepted_at: PASADO, closed_at: null, origin: 'plataforma' },
      ...['o1', 'o2'].map((p) => ({ id: `c-${p}`, patient_id: p, nutritionist_id: 'nut-lleno', status: 'aceptada',
        message: null, created_at: PASADO, accepted_at: PASADO, closed_at: null, origin: 'plataforma' })),
    ] as CareRequest[]);
  });

  it('la lista de la paciente incluye a su nutricionista con 1 cupo libre', async () => {
    como('pac');
    const lista = await repo.listAvailableNutritionists();
    expect(lista.find((n) => n.id === 'nut-lleno')).toMatchObject({ free_slots: 1 });
  });

  it('otra paciente no la ve (lleno) y elegirla → NUTRI_NO_DISPONIBLE', async () => {
    como('pac2');
    const lista = await repo.listAvailableNutritionists();
    expect(lista.map((n) => n.id)).not.toContain('nut-lleno');
    const planes = await repo.listPatientPlans();
    expect(await codigo(repo.choosePatientPlan(planes[1].id, 'nut-lleno'))).toBe('NUTRI_NO_DISPONIBLE');
  });

  it('la paciente puede elegir a su nutricionista llena', async () => {
    expect(await codigo(elegirPlan('nut-lleno'))).toBe('OK');
  });
});

describe('XK2: cambiar de nutricionista (fase 2, paciente con suscripción activa)', () => {
  /** Suscripción de paciente activa y vigente con el plan avanzado, sin nutricionista elegida. */
  async function conSuscripcionActiva(): Promise<void> {
    como('pac');
    const plan = (await repo.listPatientPlans())[1];
    const futuro = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    writeTable('patient_subscriptions', [{
      id: 'ps-pac', user_id: 'pac', plan_id: plan.id, status: 'activa', current_period_end: futuro,
      created_at: PASADO, recipes_left: 5, nutritionist_id: null,
    }]);
  }

  const aceptadas = (pacienteId: string) =>
    readTable<CareRequest>('care_requests').filter((c) => c.patient_id === pacienteId);

  it('sin suscripción activa → SIN_SUSCRIPCION', async () => {
    como('pac');
    expect(await codigo(repo.changeMyNutritionist!('nut'))).toBe('SIN_SUSCRIPCION');
  });

  it('nutricionista llena → NUTRI_NO_DISPONIBLE', async () => {
    await conSuscripcionActiva();
    como('pac');
    expect(await codigo(repo.changeMyNutritionist!('nut-lleno'))).toBe('NUTRI_NO_DISPONIBLE');
  });

  it('ya es su nutricionista → YA_ES_TU_NUTRI con el texto de la app', async () => {
    await conSuscripcionActiva();
    como('pac');
    await repo.changeMyNutritionist!('nut');
    const err = await repo.changeMyNutritionist!('nut').then(() => null, (e: unknown) => e);
    expect((err as AppError).code).toBe('YA_ES_TU_NUTRI');
    expect((err as AppError).message).toBe('Ya es tu nutricionista.');
  });

  it('cambio correcto: la anterior queda finalizada y la nueva aceptada', async () => {
    await conSuscripcionActiva();
    const otra: StoredUser = { id: 'nut3', email: 'nut3@t.test', password_hash: 'x', profile: perfil('nut3', 'nutricionista', 'Nutri tres') };
    writeTable('users', [...readTable<StoredUser>('users'), otra]);
    como('pac');
    await repo.changeMyNutritionist!('nut');
    await repo.changeMyNutritionist!('nut3');

    const filas = aceptadas('pac');
    expect(filas.find((c) => c.nutritionist_id === 'nut')?.status).toBe('finalizada');
    expect(filas.find((c) => c.nutritionist_id === 'nut3')?.status).toBe('aceptada');
    const sub = readTable<{ id: string; nutritionist_id: string | null }>('patient_subscriptions').find((s) => s.id === 'ps-pac');
    expect(sub?.nutritionist_id).toBe('nut3');
  });
});
