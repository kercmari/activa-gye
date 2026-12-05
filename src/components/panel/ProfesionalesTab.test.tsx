import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo, AppError, type CareRequest, type NutritionistOption, type PatientSubscription, type Session } from '../../data';
import { useAuth } from '../../auth/AuthContext';
import ProfesionalesTab from './ProfesionalesTab';

vi.mock('../../auth/AuthContext', () => ({ useAuth: vi.fn() }));
const fases = vi.hoisted(() => ({ fase2: true, fase3: false }));
vi.mock('../../auth/SettingsContext', () => ({
  usePhase: (n: number) => (n === 3 ? fases.fase3 : n === 2 ? fases.fase2 : true),
  useSettings: () => ({ settings: { phase1: true, phase2: true, phase3: fases.fase3 }, loading: false, reload: async () => {} }),
}));
vi.mock('../../data', () => ({
  repo: {
    getMyPatientSubscription: vi.fn(),
    listAvailableNutritionists: vi.fn(),
    changeMyNutritionist: vi.fn(),
    getMyCareRequest: vi.fn(),
    requestCare: vi.fn(),
    cancelMyCareRequest: vi.fn(),
    getMyNutritionist: vi.fn(),
    listFollowups: vi.fn(),
    getRating: vi.fn(async () => ({ average: null, count: 0 })),
    listReviews: vi.fn(async () => []),
    listPsychologists: vi.fn(),
    listMyAppointments: vi.fn(),
    requestAppointment: vi.fn(),
  },
  AppError: class AppError extends Error {
    code: string;
    constructor(code: string, message: string) {
      super(message);
      this.code = code;
      this.name = 'AppError';
    }
  },
}));

const SESSION: Session = {
  user: { id: 'u1', email: 'ana@activagye.test' },
  profile: {
    id: 'u1', full_name: 'Ana Pérez', birth_date: '2000-05-10', sex: 'femenino', phone: null, sector_id: null,
    goal: null, activity_level: null, role: 'usuario', created_at: '2026-01-01', updated_at: '2026-01-01',
  },
};

const SIN_SOLICITUD: CareRequest | null = null;

const ACEPTADA: CareRequest = {
  id: 'c1', patient_id: 'u1', nutritionist_id: 'n1', status: 'aceptada', message: null,
  created_at: '2026-11-20T10:00:00Z', accepted_at: '2026-11-21T09:00:00Z', closed_at: null, origin: 'plataforma',
};

const NUTRI_ACTUAL: NutritionistOption = {
  id: 'n1', full_name: 'Carla Vélez', avatar_url: null, rating: { average: null, count: 0 }, free_slots: 1,
};
const NUTRI_OTRA: NutritionistOption = {
  id: 'n2', full_name: 'Diego Ruiz', avatar_url: null, rating: { average: null, count: 0 }, free_slots: 2,
};

function suscripcion(over: Partial<PatientSubscription> = {}): PatientSubscription {
  return {
    id: 's1', plan_id: 'p1', plan_name: 'Plan básico', monthly_price: 20, status: 'activa',
    current_period_end: '2099-01-01T00:00:00Z', created_at: '2026-01-01', recipes_left: 4,
    nutritionist_id: 'n1', nutritionist_name: 'Carla Vélez', ...over,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  fases.fase2 = true;
  fases.fase3 = false;
  vi.mocked(useAuth).mockReturnValue({ session: SESSION, loading: false, refresh: vi.fn(async () => {}) });
  vi.mocked(repo.getMyCareRequest).mockResolvedValue(ACEPTADA);
  vi.mocked(repo.getMyNutritionist).mockResolvedValue({ id: 'n1', full_name: 'Carla Vélez', rating: { average: null, count: 0 } });
  vi.mocked(repo.listFollowups).mockResolvedValue([]);
  vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(suscripcion());
  vi.mocked(repo.listAvailableNutritionists).mockResolvedValue([NUTRI_ACTUAL, NUTRI_OTRA]);
  vi.mocked(repo.changeMyNutritionist).mockResolvedValue(undefined);
  vi.mocked(repo.listPsychologists).mockResolvedValue([]);
  vi.mocked(repo.listMyAppointments).mockResolvedValue([]);
});

function renderTab() {
  return render(
    <MemoryRouter>
      <ProfesionalesTab />
    </MemoryRouter>,
  );
}

describe('ProfesionalesTab', () => {
  it('con la suscripción activa: «Cambiar de nutricionista» lista sin el actual ni VITGO, confirma y llama changeMyNutritionist', async () => {
    const user = userEvent.setup();
    renderTab();

    await user.click(await screen.findByRole('button', { name: 'Cambiar de nutricionista' }));

    expect(await screen.findByText('Diego Ruiz')).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: /Carla Vélez/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Que VITGO me asigne uno')).not.toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: /Diego Ruiz/ }));
    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(await screen.findByRole('heading', { name: '¿Cambiar a Diego Ruiz?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sí, cambiar' }));

    await waitFor(() => expect(repo.changeMyNutritionist).toHaveBeenCalledWith('n2'));
  });

  it('sin nutricionista asignado el botón dice «Elegir mi nutricionista»', async () => {
    vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(suscripcion({ nutritionist_id: null, nutritionist_name: null }));
    renderTab();

    expect(await screen.findByRole('button', { name: 'Elegir mi nutricionista' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cambiar de nutricionista' })).not.toBeInTheDocument();
  });

  it('sin suscripción: franja «Suscríbete para elegir tu nutricionista» con «Suscribirme»', async () => {
    vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(null);
    renderTab();

    expect(await screen.findByText('Suscríbete para elegir tu nutricionista')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Suscribirme' })).toHaveAttribute('href', '/mi-panel?tab=pagos');
    expect(screen.queryByRole('button', { name: 'Cambiar de nutricionista' })).not.toBeInTheDocument();
  });

  it('con la fase 3 apagada no muestra psicólogos', async () => {
    renderTab();

    await screen.findByRole('button', { name: 'Cambiar de nutricionista' });
    expect(screen.queryByText('Elige tu psicólogo')).not.toBeInTheDocument();
    expect(screen.queryByText('Suscríbete para elegir tu psicólogo')).not.toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Valeria Mendoza' })).not.toBeInTheDocument();
  });

  it('con la fase 3 encendida y suscripción: «Elige tu psicólogo» con las tarjetas', async () => {
    fases.fase3 = true;
    renderTab();

    expect(await screen.findByRole('heading', { name: 'Elige tu psicólogo' })).toBeInTheDocument();
    expect(await screen.findByRole('article', { name: 'Valeria Mendoza' })).toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Javier Loor' })).toBeInTheDocument();
    expect(screen.getByText('Perfiles de demostración')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Pronto disponible' })).toHaveLength(6);
  });

  it('con la fase 3 encendida y sin suscripción: franja de psicólogos con «Suscribirme»', async () => {
    fases.fase3 = true;
    vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(null);
    renderTab();

    expect(await screen.findByText('Suscríbete para elegir tu psicólogo')).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Valeria Mendoza' })).not.toBeInTheDocument();
    // Dos franjas: la de nutricionista y la de psicólogos.
    expect(screen.getAllByRole('link', { name: 'Suscribirme' })).toHaveLength(2);
  });

  it('error al cargar la suscripción: muestra el error con «Reintentar»', async () => {
    vi.mocked(repo.getMyPatientSubscription).mockRejectedValueOnce(new AppError('RED', 'No se pudo cargar tu suscripción.'));
    renderTab();

    const alerta = await screen.findByRole('alert');
    expect(within(alerta).getByText('No se pudo cargar tu suscripción.')).toBeInTheDocument();
    expect(repo.getMyPatientSubscription).toHaveBeenCalledTimes(1);
    await userEvent.setup().click(within(alerta).getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('button', { name: 'Cambiar de nutricionista' })).toBeInTheDocument();
  });

  it('muestra el error si el cambio falla', async () => {
    vi.mocked(repo.changeMyNutritionist).mockRejectedValueOnce(new AppError('SIN_SUSCRIPCION', 'Necesitas una suscripción activa.'));
    const user = userEvent.setup();
    renderTab();

    await user.click(await screen.findByRole('button', { name: 'Cambiar de nutricionista' }));
    await user.click(await screen.findByRole('radio', { name: /Diego Ruiz/ }));
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    await user.click(await screen.findByRole('button', { name: 'Sí, cambiar' }));

    expect(await screen.findByText('Necesitas una suscripción activa.')).toBeInTheDocument();
  });

  it('sin nutricionistas con cupo muestra el aviso', async () => {
    vi.mocked(repo.listAvailableNutritionists).mockResolvedValue([NUTRI_ACTUAL]);
    const user = userEvent.setup();
    renderTab();

    await user.click(await screen.findByRole('button', { name: 'Cambiar de nutricionista' }));
    expect(await screen.findByText('Por ahora no hay nutricionistas con cupo')).toBeInTheDocument();
  });

  it('la sección «Tu nutricionista» conserva la solicitud de hoy (sin solicitud)', async () => {
    vi.mocked(repo.getMyCareRequest).mockResolvedValue(SIN_SOLICITUD);
    renderTab();

    expect(await screen.findByRole('button', { name: 'Solicitar nutricionista' })).toBeInTheDocument();
  });

  it('con suscripción y nutricionista aceptado: «Agendar cita con tu nutricionista» abre el diálogo', async () => {
    const user = userEvent.setup();
    renderTab();

    await user.click(await screen.findByRole('button', { name: 'Agendar cita con tu nutricionista' }));
    expect(await screen.findByRole('dialog', { name: 'Pedir cita con Carla Vélez' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('sin nutricionista aceptado no aparece el botón de cita', async () => {
    vi.mocked(repo.getMyCareRequest).mockResolvedValue(null);
    renderTab();

    await screen.findByRole('button', { name: 'Cambiar de nutricionista' });
    expect(screen.queryByRole('button', { name: 'Agendar cita con tu nutricionista' })).not.toBeInTheDocument();
  });

  it('con la fase 2 apagada no hay cita con el nutricionista ni «Mis citas»', async () => {
    fases.fase2 = false;
    renderTab();

    await screen.findByRole('heading', { name: 'Tu nutricionista' });
    expect(screen.queryByRole('button', { name: 'Agendar cita con tu nutricionista' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Mis citas' })).not.toBeInTheDocument();
  });

  it('«Mis citas» sin citas muestra el aviso', async () => {
    renderTab();

    expect(await screen.findByRole('heading', { name: 'Mis citas' })).toBeInTheDocument();
    expect(await screen.findByText('Aún no tienes citas.')).toBeInTheDocument();
  });
});
