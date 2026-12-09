import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GuideEntry, PlanDay, Session, Trial, TrialDay } from '../../data';
import AgendaPage from './AgendaPage';

const mocks = vi.hoisted(() => ({
  getMyTrial: vi.fn(),
  setTrialItemDone: vi.fn(),
  getMyPatientSubscription: vi.fn(),
  listPlanDays: vi.fn(),
  listFollowups: vi.fn(),
  listMyPrescriptions: vi.fn(),
  listGuide: vi.fn(),
  getMyCareRequest: vi.fn(),
  phase2: { on: true },
}));

vi.mock('../../data', () => ({
  repo: {
    getMyTrial: mocks.getMyTrial,
    setTrialItemDone: mocks.setTrialItemDone,
    getMyPatientSubscription: mocks.getMyPatientSubscription,
    listPlanDays: mocks.listPlanDays,
    listFollowups: mocks.listFollowups,
    listMyPrescriptions: mocks.listMyPrescriptions,
    listGuide: mocks.listGuide,
    getMyCareRequest: mocks.getMyCareRequest,
  },
}));

const SESSION = { user: { id: 'pac-1', email: 'paciente@ejemplo.ec' }, profile: {} } as unknown as Session;

vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({ session: SESSION, loading: false, refresh: async () => {} }),
}));

vi.mock('../../auth/SettingsContext', () => ({
  usePhase: (n: number) => (n === 2 ? mocks.phase2.on : true),
}));

function day(n: number, over: Partial<TrialDay> = {}): TrialDay {
  const open = n === 1;
  return {
    day_number: n,
    unlocked: open,
    unlocked_on: open ? '2026-11-21' : null,
    completed_at: null,
    items_total: 2,
    items_done: 0,
    items: open
      ? [
          { id: 'i1', at_time: '08:00', kind: 'comida', title: 'Avena con fruta', detail: 'Sin azúcar añadida', done: false },
          { id: 'i2', at_time: '13:00', kind: 'rutina', title: 'Caminata de 20 minutos', detail: null, done: false },
        ]
      : [],
    ...over,
  };
}

function trial(over: Partial<Trial> = {}): Trial {
  return {
    template_name: 'Plan de muestra',
    template_status: 'borrador',
    author_name: 'Pendiente de revisión',
    kcal_target: 1800,
    portion_factor: 1,
    started_on: '2026-11-21',
    today: '2026-11-21',
    current_day: 1,
    finished: false,
    days: [1, 2, 3, 4, 5, 6, 7].map((n) => day(n)),
    ...over,
  };
}

function renderAgenda() {
  return render(
    <MemoryRouter>
      <AgendaPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  mocks.phase2.on = true;
  mocks.getMyTrial.mockReset().mockResolvedValue(trial());
  mocks.setTrialItemDone.mockReset();
  mocks.getMyPatientSubscription.mockReset().mockResolvedValue(null);
  mocks.listPlanDays.mockReset().mockResolvedValue([]);
  mocks.listFollowups.mockReset().mockResolvedValue([]);
  mocks.listMyPrescriptions.mockReset().mockResolvedValue([]);
  mocks.listGuide.mockReset().mockResolvedValue([]);
  mocks.getMyCareRequest.mockReset().mockResolvedValue(null);
});

describe('AgendaPage', () => {
  it('muestra noviembre de 2026 con la primera fila de octubre atenuada', async () => {
    renderAgenda();
    expect(await screen.findByRole('heading', { name: 'Noviembre 2026' })).toBeInTheDocument();
    const primero = screen.getByRole('button', { name: '26 de octubre de 2026' });
    expect(primero).toHaveAttribute('data-outside', 'true');
    expect(screen.getByRole('button', { name: '1 de noviembre de 2026' })).not.toHaveAttribute('data-outside');
  });

  it('un día abierto muestra sus actividades con la hora', async () => {
    renderAgenda();
    expect(await screen.findByText('Avena con fruta')).toBeInTheDocument();
    expect(screen.getByText('Caminata de 20 minutos')).toBeInTheDocument();
    expect(screen.getByText('08:00')).toBeInTheDocument();
    expect(screen.getByText('Sábado, 21 de noviembre de 2026')).toBeInTheDocument();
  });

  it('un día cerrado muestra el candado y ningún ítem', async () => {
    renderAgenda();
    await screen.findByText('Avena con fruta');
    fireEvent.click(screen.getByRole('button', { name: '22 de noviembre de 2026' }));
    expect(screen.getByText('Este día se abre cuando completes el anterior')).toBeInTheDocument();
    expect(screen.queryByText('Avena con fruta')).not.toBeInTheDocument();
  });

  it('el día 8 sin suscripción muestra el muro con enlace a suscripción', async () => {
    renderAgenda();
    await screen.findByText('Avena con fruta');
    fireEvent.click(screen.getByRole('button', { name: '28 de noviembre de 2026' }));
    expect(await screen.findByText(/Suscríbete para que una nutricionista siga tu plan/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Suscribirme' })).toHaveAttribute('href', '/mi-plan/suscripcion');
  });

  it('con fase 2 apagada el muro no anuncia ni ofrece la suscripción', async () => {
    mocks.phase2.on = false;
    renderAgenda();
    await screen.findByText('Avena con fruta');
    fireEvent.click(screen.getByRole('button', { name: '28 de noviembre de 2026' }));
    expect(await screen.findByText('Tu semana gratis terminó en el día 7.')).toBeInTheDocument();
    expect(screen.queryByText('Próximamente.')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Suscribirme' })).not.toBeInTheDocument();
    expect(mocks.getMyPatientSubscription).not.toHaveBeenCalled();
  });

  it('con suscripción activa muestra el plan del día desde listPlanDays', async () => {
    mocks.getMyPatientSubscription.mockResolvedValue({ id: 's1', plan_id: 'p', plan_name: 'Seguimiento mensual', monthly_price: 15, status: 'activa', current_period_end: null, created_at: '2026-11-21' });
    const plan: PlanDay = {
      id: 'd8', patient_id: 'pac-1', nutritionist_id: 'nut-1', day: '2026-11-28', title: 'Semana 2: fuerza',
      meals: 'Ensalada de quinoa', exercise: 'Sentadillas 3x10', notes: null, done_at: null, patient_note: null, prescription_id: null,
      created_at: '2026-11-21', updated_at: '2026-11-21',
    };
    mocks.listPlanDays.mockResolvedValue([plan]);
    renderAgenda();
    await screen.findByText('Avena con fruta');
    fireEvent.click(screen.getByRole('button', { name: '28 de noviembre de 2026' }));
    expect(await screen.findByText('Semana 2: fuerza')).toBeInTheDocument();
    expect(screen.getByText('Ensalada de quinoa')).toBeInTheDocument();
    expect(mocks.listPlanDays).toHaveBeenCalledWith('pac-1', '2026-11-01', '2026-11-30');
  });

  it('«Volver a hoy» selecciona hoy', async () => {
    renderAgenda();
    await screen.findByText('Avena con fruta');
    fireEvent.click(screen.getByRole('button', { name: '23 de noviembre de 2026' }));
    expect(screen.getByRole('heading', { name: 'Lunes, 23 de noviembre de 2026' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Volver a hoy' }));
    expect(screen.getByRole('heading', { name: 'Sábado, 21 de noviembre de 2026' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '21 de noviembre de 2026' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('marcar un ítem desde la agenda llama a la base', async () => {
    mocks.setTrialItemDone.mockResolvedValue(trial({ days: [1, 2, 3, 4, 5, 6, 7].map((n) => (n === 1 ? day(1, { items: [{ id: 'i1', at_time: '08:00', kind: 'comida', title: 'Avena con fruta', detail: 'Sin azúcar añadida', done: true }, { id: 'i2', at_time: '13:00', kind: 'rutina', title: 'Caminata de 20 minutos', detail: null, done: false }], items_done: 1 }) : day(n))) }));
    renderAgenda();
    fireEvent.click(await screen.findByRole('button', { name: 'Marcar: Avena con fruta' }));
    await waitFor(() => expect(mocks.setTrialItemDone).toHaveBeenCalledWith('i1', true));
    expect(await screen.findByRole('button', { name: 'Desmarcar: Avena con fruta' })).toBeInTheDocument();
  });

  it('muestra error con «Reintentar» si no carga la semana', async () => {
    mocks.getMyTrial.mockRejectedValueOnce(new Error('sin red')).mockResolvedValueOnce(trial());
    renderAgenda();
    fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Avena con fruta')).toBeInTheDocument();
  });
});

function guia(n: number): GuideEntry {
  return {
    id: `g${n}`, slug: `g-${n}`, category: 'hidratacion', title: `Consejo ${n}`, summary: `Resumen ${n}`,
    objective: null, do_items: [`Sí ${n}`], avoid_items: [`Evita ${n}`], steps: [], source: null,
    published: true, sort: n, updated_at: '2026-11-01T00:00:00Z',
  };
}

describe('AgendaPage · sin «Consejos de esta semana»', () => {
  it('con la semana cargada no muestra consejos ni pide la guía', async () => {
    mocks.getMyTrial.mockResolvedValue(trial());
    mocks.listGuide.mockResolvedValue([1, 2, 3].map(guia));
    renderAgenda();
    expect(await screen.findByText('Planificación diaria')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Consejos de esta semana' })).not.toBeInTheDocument();
    expect(screen.queryByText('Consejo 1')).not.toBeInTheDocument();
    expect(mocks.listGuide).not.toHaveBeenCalled();
  });
});

describe('AgendaPage con recetas (sin semana gratis ni suscripción)', () => {
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

  it('muestra el día de la receta aunque no haya semana gratis ni suscripción', async () => {
    mocks.getMyTrial.mockResolvedValue(null);
    mocks.getMyPatientSubscription.mockResolvedValue(null);
    mocks.listPlanDays.mockResolvedValue([
      { id: 'pd1', patient_id: 'pac-1', nutritionist_id: 'nut-1', day: hoy, title: 'Día de receta', meals: 'Almuerzo: pollo', exercise: null, notes: null, done_at: null, patient_note: null, prescription_id: 'rx-1', created_at: '2026-11-21', updated_at: '2026-11-21' } as PlanDay,
    ]);
    render(<MemoryRouter><AgendaPage /></MemoryRouter>);

    expect(await screen.findByText('Día de receta')).toBeInTheDocument();
    expect(screen.getByText('Almuerzo: pollo')).toBeInTheDocument();
  });

  it('sin semana, sin suscripción y sin recetas muestra un estado vacío con salida', async () => {
    mocks.getMyTrial.mockResolvedValue(null);
    mocks.getMyPatientSubscription.mockResolvedValue(null);
    mocks.listPlanDays.mockResolvedValue([]);
    render(<MemoryRouter><AgendaPage /></MemoryRouter>);

    // El estado vacío del día tiene salida a Hoy.
    expect((await screen.findAllByText('Aún no tienes recetas')).length).toBeGreaterThanOrEqual(1);
    const salidas = screen.getAllByRole('link', { name: 'Ir a Hoy' });
    expect(salidas.length).toBeGreaterThanOrEqual(1);
    expect(salidas[0]).toHaveAttribute('href', '/mi-plan/hoy');
    // Todas las recetas van al final de la Agenda, en un desplegable cerrado.
    const todas = screen.getByText('Todas mis recetas').closest('details');
    expect(todas).not.toHaveAttribute('open');
  });
});

describe('AgendaPage · pedir a tu nutricionista para el día', () => {
  const ACTIVA = { id: 's1', plan_id: 'p', plan_name: 'Seguimiento mensual', monthly_price: 15, status: 'activa', current_period_end: null, created_at: '2026-11-21' };
  const TITULO = 'Pedir a un profesional para este día';

  it('aparece con suscripción activa en un día libre de hoy en adelante', async () => {
    mocks.getMyPatientSubscription.mockResolvedValue(ACTIVA);
    renderAgenda();
    await screen.findByText('Avena con fruta');
    fireEvent.click(screen.getByRole('button', { name: '28 de noviembre de 2026' }));
    expect(await screen.findByRole('heading', { name: TITULO })).toBeInTheDocument();
  });

  it('no aparece con la fase 2 apagada, aunque haya suscripción', async () => {
    mocks.phase2.on = false;
    mocks.getMyPatientSubscription.mockResolvedValue(ACTIVA);
    renderAgenda();
    await screen.findByText('Avena con fruta');
    fireEvent.click(screen.getByRole('button', { name: '28 de noviembre de 2026' }));
    await screen.findByText('Tu semana gratis terminó en el día 7.');
    expect(screen.queryByRole('heading', { name: TITULO })).not.toBeInTheDocument();
    expect(mocks.getMyCareRequest).not.toHaveBeenCalled();
  });

  it('no aparece sin suscripción activa (sigue el muro)', async () => {
    renderAgenda();
    await screen.findByText('Avena con fruta');
    fireEvent.click(screen.getByRole('button', { name: '28 de noviembre de 2026' }));
    expect(await screen.findByText(/Suscríbete para que una nutricionista siga tu plan/)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: TITULO })).not.toBeInTheDocument();
  });

  it('no aparece en un día pasado', async () => {
    mocks.getMyPatientSubscription.mockResolvedValue(ACTIVA);
    renderAgenda();
    await screen.findByText('Avena con fruta');
    fireEvent.click(screen.getByRole('button', { name: '20 de noviembre de 2026' }));
    expect(screen.queryByRole('heading', { name: TITULO })).not.toBeInTheDocument();
  });

  it('no aparece en un día cerrado de la semana gratis', async () => {
    mocks.getMyPatientSubscription.mockResolvedValue(ACTIVA);
    renderAgenda();
    await screen.findByText('Avena con fruta');
    fireEvent.click(screen.getByRole('button', { name: '22 de noviembre de 2026' }));
    expect(screen.getByText('Este día se abre cuando completes el anterior')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: TITULO })).not.toBeInTheDocument();
  });

  it('no aparece en un día que ya tiene plan del nutricionista', async () => {
    mocks.getMyPatientSubscription.mockResolvedValue(ACTIVA);
    mocks.listPlanDays.mockResolvedValue([
      { id: 'd8', patient_id: 'pac-1', nutritionist_id: 'nut-1', day: '2026-11-28', title: 'Semana 2: fuerza', meals: 'Ensalada', exercise: null, notes: null, done_at: null, patient_note: null, prescription_id: null, created_at: '2026-11-21', updated_at: '2026-11-21' } as PlanDay,
    ]);
    renderAgenda();
    await screen.findByText('Avena con fruta');
    fireEvent.click(screen.getByRole('button', { name: '28 de noviembre de 2026' }));
    expect(await screen.findByText('Semana 2: fuerza')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: TITULO })).not.toBeInTheDocument();
  });
});
