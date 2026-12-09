import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { repo, type DailyCheckin, type PatientSubscription, type Prescription, type Trial, type TrialDay } from '../../data';
import { usePhase } from '../../auth/SettingsContext';
import { todayGuayaquil } from '../../components/plan/fechasPlan';
import HoyPage from './HoyPage';

vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({ session: { user: { id: 'pac-1', email: 'ana@ejemplo.ec' }, profile: {} }, loading: false, refresh: async () => {} }),
}));

vi.mock('../../auth/SettingsContext', () => ({
  usePhase: vi.fn(() => true),
}));

// La guía de hoy tiene su propio test; aquí solo se marca cuándo se monta y con qué día.
vi.mock('../../components/guide/GuiaDelDia', () => ({
  default: ({ dia }: { dia: number }) => <div data-testid="guia-del-dia">{`Día ${dia}`}</div>,
}));

vi.mock('../../data', () => ({
  repo: {
    getMyIntake: vi.fn(),
    startMyTrial: vi.fn(),
    getMyTrial: vi.fn(),
    setTrialItemDone: vi.fn(),
    getTodayCheckin: vi.fn(),
    saveTodayCheckin: vi.fn(),
    listMyPrescriptions: vi.fn(),
    listPlanDays: vi.fn(),
    listFollowups: vi.fn(),
    listGuide: vi.fn(),
    getMyPatientSubscription: vi.fn(),
  },
}));

const mock = vi.mocked(repo);

function dia(n: number, over: Partial<TrialDay> = {}): TrialDay {
  return {
    day_number: n,
    unlocked: false,
    unlocked_on: null,
    completed_at: null,
    items_total: 0,
    items_done: 0,
    items: [],
    ...over,
  };
}

function semana(over: Partial<Trial> = {}, dias?: TrialDay[]): Trial {
  const base: TrialDay[] = dias ?? [
    dia(1, {
      unlocked: true,
      unlocked_on: '2026-11-21',
      items_total: 4,
      items_done: 0,
      items: [
        { id: 'i1', at_time: '08:00', kind: 'comida', title: 'Avena con fruta', detail: 'Una taza de avena', done: false },
        { id: 'i2', at_time: '18:00', kind: 'rutina', title: 'Caminar 20 minutos', detail: null, done: false },
        { id: 'i3', at_time: '21:00', kind: 'habito', title: 'Dormir 8 horas', detail: null, done: false },
        { id: 'i4', at_time: '13:00', kind: 'comida', title: 'Pollo con ensalada', detail: null, done: false },
      ],
    }),
    dia(2, { unlocked_on: '2026-11-22' }),
    dia(3), dia(4), dia(5), dia(6), dia(7),
  ];
  return {
    template_name: 'Plan equilibrado',
    template_status: 'aprobada',
    author_name: 'Nutricionista',
    kcal_target: 1850,
    portion_factor: 1.2,
    started_on: '2026-11-21',
    today: '2026-11-21',
    current_day: 1,
    finished: false,
    days: base,
    ...over,
  };
}

const checkinHoy: DailyCheckin = {
  id: 'c1',
  checkin_date: '2026-11-21',
  mood: 4,
  weight_kg: 64.5,
  water_glasses: 6,
  note: null,
  created_at: '2026-11-21T13:00:00Z',
};

function renderPagina() {
  return render(
    <MemoryRouter>
      <HoyPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  mock.getMyPatientSubscription.mockResolvedValue(null);
  mock.getTodayCheckin.mockResolvedValue(null);
  mock.listMyPrescriptions.mockResolvedValue([]);
  mock.listPlanDays.mockResolvedValue([]);
  mock.listFollowups.mockResolvedValue([]);
  mock.listGuide.mockResolvedValue([]);
  Element.prototype.scrollIntoView = vi.fn();
});

function receta(over: Partial<Prescription> = {}): Prescription {
  return {
    id: 'rx-1',
    patient_id: 'pac-1',
    nutritionist_id: 'nut-1',
    kind: 'dieta',
    title: 'Plan de desayunos',
    body: 'Avena con fruta',
    status: 'entregada',
    counts_against_patient: true,
    delivered_at: '2026-11-20T15:00:00Z',
    created_at: '2026-11-20T14:00:00Z',
    updated_at: '2026-11-20T15:00:00Z',
    ...over,
  };
}

describe('HoyPage sin semana', () => {
  it('sin ficha: invita a llenarla con enlace a la ficha', async () => {
    mock.getMyTrial.mockResolvedValue(null);
    mock.getMyIntake.mockResolvedValue(null);
    renderPagina();
    expect(await screen.findByText('Llena tu ficha para empezar tu semana gratis')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Llenar mi ficha' })).toHaveAttribute('href', '/mi-plan/ficha');
  });

  it('con ficha: genera la semana con el botón', async () => {
    const user = userEvent.setup();
    mock.getMyTrial.mockResolvedValueOnce(null).mockResolvedValue(semana());
    mock.getMyIntake.mockResolvedValue({} as never);
    mock.startMyTrial.mockResolvedValue(semana());
    renderPagina();
    await user.click(await screen.findByRole('button', { name: 'Empezar mi semana' }));
    expect(mock.startMyTrial).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Plan equilibrado')).toBeInTheDocument();
  });

  it('REQUIERE_NUTRICIONISTA: explica y enlaza a la nutricionista', async () => {
    const user = userEvent.setup();
    mock.getMyTrial.mockResolvedValue(null);
    mock.getMyIntake.mockResolvedValue({} as never);
    mock.startMyTrial.mockRejectedValue(Object.assign(new Error('x'), { name: 'AppError', code: 'REQUIERE_NUTRICIONISTA' }));
    renderPagina();
    await user.click(await screen.findByRole('button', { name: 'Empezar mi semana' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('no recibes un plan automático');
    expect(screen.getByRole('link', { name: 'Pedir atención a una nutricionista' })).toHaveAttribute(
      'href',
      '/solicitudes',
    );
  });

  it('REQUIERE_NUTRICIONISTA con fase 2 apagada: solo explica, sin enlace a la nutricionista', async () => {
    const user = userEvent.setup();
    vi.mocked(usePhase).mockReturnValue(false);
    mock.getMyTrial.mockResolvedValue(null);
    mock.getMyIntake.mockResolvedValue({} as never);
    mock.startMyTrial.mockRejectedValue(Object.assign(new Error('x'), { name: 'AppError', code: 'REQUIERE_NUTRICIONISTA' }));
    renderPagina();
    await user.click(await screen.findByRole('button', { name: 'Empezar mi semana' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Por tu condición de salud, tu plan lo armará una nutricionista. Te avisaremos cuando esté disponible.',
    );
    expect(screen.queryByRole('link', { name: 'Pedir atención a una nutricionista' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a mi perfil' })).toHaveAttribute('href', '/perfil');
  });

  it('muestra cargando mientras revisa la semana', () => {
    mock.getMyTrial.mockReturnValue(new Promise(() => undefined));
    mock.getMyIntake.mockReturnValue(new Promise(() => undefined));
    renderPagina();
    expect(screen.getByText('Cargando tu semana…')).toBeInTheDocument();
  });

  it('error al cargar la semana: muestra Reintentar', async () => {
    mock.getMyTrial.mockRejectedValue(new Error('caída'));
    renderPagina();
    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});

describe('HoyPage con semana', () => {
  it('día con ítems: marcar uno llama setTrialItemDone', async () => {
    const user = userEvent.setup();
    mock.getMyTrial.mockResolvedValue(semana());
    mock.setTrialItemDone.mockResolvedValue(semana());
    renderPagina();
    expect(await screen.findByText('Avena con fruta')).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: /Avena con fruta/ }));
    expect(mock.setTrialItemDone).toHaveBeenCalledWith('i1', true);
  });

  it('muestra Día N de 7 y la plantilla, sin kcal ni porciones', async () => {
    mock.getMyTrial.mockResolvedValue(semana());
    renderPagina();
    expect(await screen.findByRole('heading', { name: 'Día 1 de 7' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tu lista de hoy' })).toBeInTheDocument();
    expect(screen.queryByText(/Porciones/)).not.toBeInTheDocument();
    expect(screen.queryByText(/kcal/)).not.toBeInTheDocument();
  });

  it('plantilla en borrador: lo dice con claridad', async () => {
    mock.getMyTrial.mockResolvedValue(semana({ template_status: 'borrador' }));
    renderPagina();
    expect(await screen.findByText('Plan de muestra pendiente de revisión por una nutricionista.')).toBeInTheDocument();
  });

  it('un toque en la carita guarda el registro de hoy (sin vasos de agua)', async () => {
    const user = userEvent.setup();
    mock.getMyTrial.mockResolvedValue(semana());
    mock.saveTodayCheckin.mockResolvedValue(checkinHoy);
    renderPagina();
    await user.click(await screen.findByRole('button', { name: '4 de 5, Bien' }));
    await waitFor(() =>
      expect(mock.saveTodayCheckin).toHaveBeenCalledWith({ mood: 4, weight_kg: null, water_glasses: null, note: null }),
    );
    expect(screen.queryByRole('button', { name: /Guardar/ })).not.toBeInTheDocument();
  });

  it('registro de hoy ya guardado: una línea con la carita y «Cambiar»', async () => {
    mock.getMyTrial.mockResolvedValue(semana());
    mock.getTodayCheckin.mockResolvedValue(checkinHoy);
    renderPagina();
    expect(await screen.findByRole('heading', { name: /^Hoy te sientes/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cambiar' })).toBeInTheDocument();
  });

  it('falta para abrir el día siguiente: una línea con lo que falta', async () => {
    mock.getMyTrial.mockResolvedValue(semana());
    renderPagina();
    expect(
      await screen.findByText('Para abrir el Día 2 mañana te falta marcar 2 actividades y decir cómo te sientes.'),
    ).toBeInTheDocument();
  });

  it('con registro guardado: el aviso solo pide las actividades', async () => {
    mock.getMyTrial.mockResolvedValue(semana());
    mock.getTodayCheckin.mockResolvedValue(checkinHoy);
    renderPagina();
    expect(await screen.findByText('Para abrir el Día 2 mañana te falta marcar 2 actividades.')).toBeInTheDocument();
  });

  it('el aviso va después del registro de hoy', async () => {
    mock.getMyTrial.mockResolvedValue(semana());
    renderPagina();
    const aviso = await screen.findByTestId('aviso-falta');
    const tarjeta = document.getElementById('registro-de-hoy') as HTMLElement;
    expect(tarjeta.compareDocumentPosition(aviso) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('no muestra la palabra «chequeo» al paciente en Hoy', async () => {
    mock.getMyTrial.mockResolvedValue(semana());
    renderPagina();
    await screen.findByRole('heading', { name: 'Día 1 de 7' });
    expect(document.body.textContent ?? '').not.toMatch(/chequeo/i);
  });

  it('Hoy no muestra la lista suelta de recetas ni «Aún no tienes recetas»', async () => {
    mock.getMyTrial.mockResolvedValue(semana());
    mock.listMyPrescriptions.mockResolvedValue([receta()]);
    renderPagina();
    await screen.findByRole('heading', { name: 'Día 1 de 7' });
    expect(screen.queryByRole('heading', { name: 'Recetas de tu nutricionista' })).not.toBeInTheDocument();
    expect(screen.queryByText('Plan de desayunos')).not.toBeInTheDocument();
    expect(screen.queryByText('Aún no tienes recetas')).not.toBeInTheDocument();
    expect(mock.listMyPrescriptions).not.toHaveBeenCalled();
  });

  it('con la receta de hoy: aparece dentro de la lista del día, en un desplegable cerrado', async () => {
    const hoy = todayGuayaquil();
    mock.getMyTrial.mockResolvedValue(semana());
    mock.listPlanDays.mockResolvedValue([
      { id: 'pd1', patient_id: 'pac-1', nutritionist_id: 'nut-1', day: hoy, title: 'Día de receta', meals: 'Almuerzo: pollo', exercise: null, notes: null, done_at: null, patient_note: null, prescription_id: 'rx-1', created_at: hoy, updated_at: hoy },
    ]);
    renderPagina();
    const resumen = await screen.findByText('De tu nutricionista');
    expect(resumen.closest('details')).not.toHaveAttribute('open');
    expect(screen.getByText('Día de receta')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Recetas de tu nutricionista' })).not.toBeInTheDocument();
  });

  it('día completado: dice que el día siguiente se abre mañana', async () => {
    const items = [
      { id: 'i1', at_time: '08:00', kind: 'comida' as const, title: 'Avena', detail: null, done: true },
      { id: 'i2', at_time: '18:00', kind: 'rutina' as const, title: 'Caminar', detail: null, done: true },
      { id: 'i3', at_time: '21:00', kind: 'habito' as const, title: 'Dormir', detail: null, done: false },
      { id: 'i4', at_time: '13:00', kind: 'comida' as const, title: 'Pollo', detail: null, done: false },
    ];
    // Estado real de la base al completar el Día 1: current_day null y completed_at puesto.
    const dias = [
      dia(1, { unlocked: true, unlocked_on: '2026-11-21', completed_at: '2026-11-21T20:00:00Z', items_total: 4, items_done: 2, items }),
      dia(2, { unlocked_on: '2026-11-22' }),
      dia(3), dia(4), dia(5), dia(6), dia(7),
    ];
    mock.getMyTrial.mockResolvedValue(semana({ current_day: null }, dias));
    mock.getTodayCheckin.mockResolvedValue(checkinHoy);
    renderPagina();
    expect(await screen.findByText('¡Día 1 completado! El Día 2 se abre mañana.')).toBeInTheDocument();
    expect(screen.queryByText(/Vuelve mañana/)).not.toBeInTheDocument();
  });

  it('día completado: el encabezado muestra el día completado con ✓ «Día completado», no «de 7»', async () => {
    const dias = [
      dia(1, { unlocked: true, unlocked_on: '2026-11-21', completed_at: '2026-11-21T20:00:00Z', items_total: 4, items_done: 2 }),
      dia(2, { unlocked_on: '2026-11-22' }),
      dia(3), dia(4), dia(5), dia(6), dia(7),
    ];
    mock.getMyTrial.mockResolvedValue(semana({ current_day: null }, dias));
    mock.getTodayCheckin.mockResolvedValue(checkinHoy);
    renderPagina();
    const encabezado = (await waitFor(() => {
      const h = document.getElementById('hoy-titulo');
      expect(h).toHaveTextContent('Día 1');
      return h?.closest('section') as HTMLElement;
    }));
    expect(within(encabezado).getByRole('heading', { name: 'Día 1', level: 2 })).toBeInTheDocument();
    expect(within(encabezado).getByText('Día completado')).toBeInTheDocument();
    expect(encabezado).not.toHaveTextContent('de 7');
  });

  it('día completado con apertura en otra fecha: lo dice con la fecha larga', async () => {
    const dias = [
      dia(1, { unlocked: true, unlocked_on: '2026-11-21', completed_at: '2026-11-21T20:00:00Z', items_total: 4, items_done: 2 }),
      dia(2, { unlocked_on: '2026-11-24' }),
      dia(3), dia(4), dia(5), dia(6), dia(7),
    ];
    mock.getMyTrial.mockResolvedValue(semana({ current_day: null }, dias));
    mock.getTodayCheckin.mockResolvedValue(checkinHoy);
    renderPagina();
    expect(await screen.findByText(/^¡Día 1 completado! El Día 2 se abre el .*noviembre\.$/)).toBeInTheDocument();
  });

  it('sin día completado antes del siguiente: deja el mensaje de vuelve mañana', async () => {
    const dias = [
      dia(1, { unlocked: true, unlocked_on: '2026-11-21', items_total: 4, items_done: 0 }),
      dia(2, { unlocked_on: '2026-11-22' }),
      dia(3), dia(4), dia(5), dia(6), dia(7),
    ];
    mock.getMyTrial.mockResolvedValue(semana({ current_day: null }, dias));
    renderPagina();
    expect(await screen.findByText(/Vuelve mañana: tu Día 2 se abre el/)).toBeInTheDocument();
  });

  it('mientras carga la semana no monta la guía de hoy; con la semana cargada va dentro de la lista de hoy', async () => {
    mock.getMyTrial.mockReturnValue(new Promise(() => undefined));
    mock.getMyIntake.mockReturnValue(new Promise(() => undefined));
    const { unmount } = renderPagina();
    expect(screen.queryByTestId('guia-del-dia')).not.toBeInTheDocument();
    unmount();
    mock.getMyTrial.mockResolvedValue(semana());
    renderPagina();
    const guia = await screen.findByTestId('guia-del-dia');
    expect(guia).toHaveTextContent('Día 1');
    expect(guia.closest('[aria-labelledby="dia-titulo"]')).not.toBeNull();
    expect(screen.queryByRole('heading', { name: 'Consejos de esta semana' })).not.toBeInTheDocument();
  });

  it('semana completada: tarjeta con enlace a suscribirse', async () => {
    const completos = Array.from({ length: 7 }, (_, i) =>
      dia(i + 1, { unlocked: true, unlocked_on: '2026-11-21', completed_at: '2026-11-27T20:00:00Z' }),
    );
    mock.getMyTrial.mockResolvedValue(semana({ current_day: null, finished: true }, completos));
    renderPagina();
    expect(await screen.findByRole('heading', { name: '¡Semana completada!' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Suscribirme para seguir' })).toHaveAttribute('href', '/mi-plan/suscripcion');
  });

  it('semana completada con fase 2 apagada: sin botón de suscribirse', async () => {
    vi.mocked(usePhase).mockReturnValue(false);
    const completos = Array.from({ length: 7 }, (_, i) =>
      dia(i + 1, { unlocked: true, unlocked_on: '2026-11-21', completed_at: '2026-11-27T20:00:00Z' }),
    );
    mock.getMyTrial.mockResolvedValue(semana({ current_day: null, finished: true }, completos));
    renderPagina();
    expect(await screen.findByRole('heading', { name: '¡Semana completada!' })).toBeInTheDocument();
    expect(screen.getByText('Tu semana gratis llegó a su fin.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Suscribirme para seguir' })).not.toBeInTheDocument();
  });
});

function suscripcion(over: Partial<PatientSubscription> = {}): PatientSubscription {
  return {
    id: 's1', plan_id: 'p1', plan_name: 'Plan básico', monthly_price: 20, status: 'activa',
    current_period_end: '2099-01-01T00:00:00Z', created_at: '2026-01-01', recipes_left: 4,
    nutritionist_id: null, nutritionist_name: null, ...over,
  };
}

describe('botón Suscribirme (Hoy)', () => {
  beforeEach(() => {
    mock.getMyTrial.mockResolvedValue(semana());
    mock.getMyIntake.mockResolvedValue({} as never);
  });

  it('sin plan: botón Suscribirme que lleva a la pestaña de suscripción', async () => {
    renderPagina();
    const boton = await screen.findByRole('link', { name: 'Suscribirme' });
    expect(boton).toHaveAttribute('href', '/mi-plan/suscripcion');
  });

  it('con suscripción activa vigente no hay botón', async () => {
    mock.getMyPatientSubscription.mockResolvedValue(suscripcion());
    renderPagina();
    await screen.findByRole('heading', { name: 'Día 1 de 7' });
    await waitFor(() => expect(mock.getMyPatientSubscription).toHaveBeenCalled());
    expect(screen.queryByRole('link', { name: 'Suscribirme' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ver mi solicitud' })).not.toBeInTheDocument();
  });

  it('con suscripción pendiente muestra Ver mi solicitud', async () => {
    mock.getMyPatientSubscription.mockResolvedValue(suscripcion({ status: 'pendiente', current_period_end: null }));
    renderPagina();
    expect(await screen.findByRole('link', { name: 'Ver mi solicitud' })).toHaveAttribute('href', '/mi-plan/suscripcion');
    expect(screen.queryByRole('link', { name: 'Suscribirme' })).not.toBeInTheDocument();
  });

  it('al encender la fase 2 no hay botón hasta que responde la suscripción', async () => {
    vi.mocked(usePhase).mockReturnValue(false);
    const { rerender } = renderPagina();
    await screen.findByRole('heading', { name: 'Día 1 de 7' });

    vi.mocked(usePhase).mockReturnValue(true);
    mock.getMyPatientSubscription.mockReturnValue(new Promise(() => {}));
    rerender(
      <MemoryRouter>
        <HoyPage />
      </MemoryRouter>,
    );

    expect(mock.getMyPatientSubscription).toHaveBeenCalled();
    expect(screen.queryByRole('link', { name: 'Suscribirme' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ver mi solicitud' })).not.toBeInTheDocument();
  });

  it('con la fase 2 apagada no hay botón ni llamada', async () => {
    vi.mocked(usePhase).mockReturnValue(false);
    renderPagina();
    await screen.findByRole('heading', { name: 'Día 1 de 7' });
    expect(screen.queryByRole('link', { name: 'Suscribirme' })).not.toBeInTheDocument();
    expect(mock.getMyPatientSubscription).not.toHaveBeenCalled();
  });

  it('mientras carga la suscripción no hay botón', async () => {
    mock.getMyPatientSubscription.mockReturnValue(new Promise(() => {}));
    renderPagina();
    await screen.findByRole('heading', { name: 'Día 1 de 7' });
    expect(screen.queryByRole('link', { name: 'Suscribirme' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ver mi solicitud' })).not.toBeInTheDocument();
  });
});

afterEach(() => {
  vi.mocked(usePhase).mockReturnValue(true);
});
