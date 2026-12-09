import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo, AppError, type CareRequest, type NutritionistCard, type NutritionistOption, type PatientSubscription, type Psychologist, type Session } from '../../data';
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
    listNutritionists: vi.fn(),
    requestNutritionist: vi.fn(),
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

const PSICOLOGA: Psychologist = {
  id: 'psi1', full_name: 'Valeria Mendoza', avatar_url: null, specialty: 'Ansiedad', years_experience: 6, bio: 'Terapia breve.', appointments_done: 3,
};

const SIN_SOLICITUD_ABIERTA: CareRequest = {
  id: 's1', patient_id: 'u1', nutritionist_id: null, status: 'abierta', message: 'Quiero bajar de peso',
  created_at: '2026-12-01T10:00:00Z', accepted_at: null, closed_at: null, origin: 'plataforma',
};

const ACEPTADA: CareRequest = {
  id: 'c1', patient_id: 'u1', nutritionist_id: 'n1', status: 'aceptada', message: null,
  created_at: '2026-11-20T10:00:00Z', accepted_at: '2026-11-21T09:00:00Z', closed_at: null, origin: 'plataforma',
};

const NUTRI_ACTUAL: NutritionistOption = {
  id: 'n1', full_name: 'Carla Vélez', avatar_url: null, rating: { average: null, count: 0 }, free_slots: 1,
};
const VITRINA_CON_CUPO: NutritionistCard = {
  id: 'n2', full_name: 'Diego Ruiz', avatar_url: null, specialty: 'Nutrición deportiva', years_experience: 5, bio: null, has_room: true,
};
const VITRINA_SIN_CUPO: NutritionistCard = {
  id: 'n3', full_name: 'Sofía Lara', avatar_url: null, specialty: null, years_experience: null, bio: null, has_room: false,
};
const FICHA_NUTRI_ACTUAL: NutritionistCard = {
  id: 'n1', full_name: 'Carla Vélez', avatar_url: null, specialty: 'Nutrición clínica', years_experience: 3, bio: null, has_room: false,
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
  vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(suscripcion());
  vi.mocked(repo.listAvailableNutritionists).mockResolvedValue([NUTRI_ACTUAL, NUTRI_OTRA]);
  vi.mocked(repo.changeMyNutritionist).mockResolvedValue(undefined);
  vi.mocked(repo.listPsychologists).mockResolvedValue([]);
  vi.mocked(repo.listMyAppointments).mockResolvedValue([]);
  vi.mocked(repo.listNutritionists).mockResolvedValue([FICHA_NUTRI_ACTUAL, VITRINA_CON_CUPO, VITRINA_SIN_CUPO]);
  vi.mocked(repo.requestNutritionist).mockResolvedValue('s9');
});

function renderTab() {
  return render(
    <MemoryRouter>
      <ProfesionalesTab />
    </MemoryRouter>,
  );
}

describe('ProfesionalesTab', () => {
  it('con nutricionista elegido: una sola tarjeta con Solicitar cita, Ver perfil y Eliminar (sin «Mis citas» ni vitrina)', async () => {
    renderTab();

    const tarjeta = await screen.findByRole('article', { name: 'Carla Vélez' });
    expect(within(tarjeta).getByText('Nutricionista')).toBeInTheDocument();
    expect(within(tarjeta).getByText(/Te atiende desde/)).toBeInTheDocument();
    expect(within(tarjeta).getByRole('button', { name: 'Solicitar cita' })).toBeInTheDocument();
    expect(within(tarjeta).getByRole('button', { name: 'Ver perfil' })).toHaveAttribute('aria-expanded', 'false');
    expect(within(tarjeta).getByRole('button', { name: 'Eliminar' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Mis citas' })).not.toBeInTheDocument();
    expect(screen.queryByText('Elige tu psicólogo')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Elegir nutricionista' })).not.toBeInTheDocument();
    expect(screen.queryByText('Diego Ruiz')).not.toBeInTheDocument();
  });

  it('«Ver perfil» abre y cierra el panel con aria-expanded y muestra la ficha pública', async () => {
    const user = userEvent.setup();
    renderTab();

    const tarjeta = await screen.findByRole('article', { name: 'Carla Vélez' });
    const boton = within(tarjeta).getByRole('button', { name: 'Ver perfil' });
    expect(within(tarjeta).queryByText('Nutrición clínica')).not.toBeInTheDocument();

    await user.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    expect(await within(tarjeta).findByText('Nutrición clínica')).toBeInTheDocument();
    expect(within(tarjeta).getByText('Aún sin calificaciones')).toBeInTheDocument();
    // Sin fase 3 no hay formulario de reseña.
    expect(screen.queryByRole('heading', { name: 'Califica a tu nutricionista' })).not.toBeInTheDocument();

    await user.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'false');
  });

  it('con la fase 3 encendida, «Ver perfil» muestra el formulario «Califica a tu nutricionista»', async () => {
    fases.fase3 = true;
    const user = userEvent.setup();
    renderTab();

    const tarjeta = await screen.findByRole('article', { name: 'Carla Vélez' });
    expect(screen.queryByRole('heading', { name: 'Califica a tu nutricionista' })).not.toBeInTheDocument();
    await user.click(within(tarjeta).getByRole('button', { name: 'Ver perfil' }));
    expect(await screen.findByRole('heading', { name: 'Califica a tu nutricionista' })).toBeInTheDocument();
  });

  it('«Solicitar cita» abre el diálogo de cita con el nutricionista elegido', async () => {
    const user = userEvent.setup();
    renderTab();

    const tarjeta = await screen.findByRole('article', { name: 'Carla Vélez' });
    await user.click(within(tarjeta).getByRole('button', { name: 'Solicitar cita' }));
    expect(await screen.findByRole('dialog', { name: 'Pedir cita con Carla Vélez' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('«Eliminar» pide confirmación y cancela la atención (cancelMyCareRequest)', async () => {
    const user = userEvent.setup();
    renderTab();

    const tarjeta = await screen.findByRole('article', { name: 'Carla Vélez' });
    await user.click(within(tarjeta).getByRole('button', { name: 'Eliminar' }));
    expect(await screen.findByRole('heading', { name: '¿Cancelar la atención?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sí, cancelar' }));

    await waitFor(() => expect(repo.cancelMyCareRequest).toHaveBeenCalledWith('c1'));
  });

  it('sin nutricionista: tarjeta «Aún no tienes nutricionista»; el chooser solo aparece al pulsar «Elegir nutricionista»', async () => {
    vi.mocked(repo.getMyCareRequest).mockResolvedValue(SIN_SOLICITUD);
    const user = userEvent.setup();
    renderTab();

    expect(await screen.findByText('Aún no tienes nutricionista')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Elige tu nutricionista' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Solicitar a Diego Ruiz' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Elegir nutricionista' }));
    expect(await screen.findByRole('heading', { name: 'Elige tu nutricionista' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Solicitar a Diego Ruiz' })).toBeInTheDocument();
  });

  it('solicitud abierta dirigida: al elegir se ve «Solicitud enviada a …», «Abrir chat» y la vitrina con la nota', async () => {
    vi.mocked(repo.getMyCareRequest).mockResolvedValue({ ...SIN_SOLICITUD_ABIERTA, nutritionist_id: 'n2' });
    const user = userEvent.setup();
    renderTab();

    await user.click(await screen.findByRole('button', { name: 'Elegir nutricionista' }));
    expect(await screen.findByText('Solicitud enviada a Diego Ruiz · Esperando respuesta')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir chat' })).toHaveAttribute('href', '/solicitudes/s1');
    expect(screen.getByText('Puedes cambiar a quién se la envías.')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Solicitar a Diego Ruiz' })).toBeInTheDocument();
  });

  it('solicitud abierta sin dirigir: al elegir se ve la espera y la vitrina', async () => {
    vi.mocked(repo.getMyCareRequest).mockResolvedValue({ ...SIN_SOLICITUD_ABIERTA, nutritionist_id: null });
    const user = userEvent.setup();
    renderTab();

    await user.click(await screen.findByRole('button', { name: 'Elegir nutricionista' }));
    expect(await screen.findByText('Tu solicitud está esperando a un nutricionista')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Solicitar a Diego Ruiz' })).toBeInTheDocument();
    expect(screen.getByText('Elige a tu nutricionista y cuéntale qué quieres lograr: tu solicitud le llega directo.')).toBeInTheDocument();
  });

  it('error al cargar la suscripción: muestra el error con «Reintentar»', async () => {
    vi.mocked(repo.getMyPatientSubscription).mockRejectedValueOnce(new AppError('RED', 'No se pudo cargar tu suscripción.'));
    renderTab();

    const alerta = await screen.findByRole('alert');
    expect(within(alerta).getByText('No se pudo cargar tu suscripción.')).toBeInTheDocument();
    expect(repo.getMyPatientSubscription).toHaveBeenCalledTimes(1);
    await userEvent.setup().click(within(alerta).getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('article', { name: 'Carla Vélez' })).toBeInTheDocument();
  });

  it('sin suscripción: franja «Suscríbete para elegir tu nutricionista», sin tarjetas ni vitrina', async () => {
    vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(null);
    vi.mocked(repo.getMyCareRequest).mockResolvedValue(null);
    renderTab();

    expect(await screen.findByText('Suscríbete para elegir tu nutricionista')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Suscribirme' })).toHaveAttribute('href', '/mi-plan/suscripcion');
    expect(screen.queryByRole('article', { name: 'Carla Vélez' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Elegir nutricionista' })).not.toBeInTheDocument();
    expect(repo.listNutritionists).not.toHaveBeenCalled();
  });

  it('con la fase 3 apagada no hay bloque de psicólogos', async () => {
    renderTab();

    await screen.findByRole('article', { name: 'Carla Vélez' });
    expect(screen.queryByText('Aún no tienes psicólogo')).not.toBeInTheDocument();
    expect(screen.queryByText('Elige tu psicólogo')).not.toBeInTheDocument();
    expect(screen.queryByText('Suscríbete para elegir tu psicólogo')).not.toBeInTheDocument();
    expect(repo.listPsychologists).not.toHaveBeenCalled();
  });

  it('fase 3 y sin psicólogo elegido: tarjeta «Aún no tienes psicólogo» con «Elegir psicólogo» → /psicologia', async () => {
    fases.fase3 = true;
    renderTab();

    expect(await screen.findByText('Aún no tienes psicólogo')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Elegir psicólogo' })).toHaveAttribute('href', '/psicologia');
    expect(screen.queryByRole('heading', { name: 'Elige tu psicólogo' })).not.toBeInTheDocument();
  });

  it('fase 3 y psicóloga elegida: tarjeta con «Solicitar cita» y «Ver perfil», sin «Eliminar»', async () => {
    fases.fase3 = true;
    vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(suscripcion());
    vi.mocked(repo.listPsychologists).mockResolvedValue([PSICOLOGA]);
    const user = userEvent.setup();
    vi.mocked(useAuth).mockReturnValue({ session: { ...SESSION, profile: { ...SESSION.profile, preferred_psychologist: 'psi1' } }, loading: false, refresh: vi.fn(async () => {}) });
    renderTab();

    const tarjeta = await screen.findByRole('article', { name: 'Valeria Mendoza' });
    expect(within(tarjeta).getByText('Psicólogo')).toBeInTheDocument();
    expect(within(tarjeta).queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument();
    expect(screen.queryByText('Aún no tienes psicólogo')).not.toBeInTheDocument();

    await user.click(within(tarjeta).getByRole('button', { name: 'Ver perfil' }));
    expect(await within(tarjeta).findByText('Terapia breve.')).toBeInTheDocument();

    await user.click(within(tarjeta).getByRole('button', { name: 'Solicitar cita' }));
    expect(await screen.findByRole('dialog', { name: 'Pedir cita con Valeria Mendoza' })).toBeInTheDocument();
  });

  it('fase 3 con suscripción sin nutricionista ni psicóloga: solo las dos tarjetas «Aún no tienes …»', async () => {
    fases.fase3 = true;
    vi.mocked(repo.getMyCareRequest).mockResolvedValue(null);
    vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(suscripcion({ nutritionist_id: null, nutritionist_name: null }));
    renderTab();

    expect(await screen.findByText('Aún no tienes nutricionista')).toBeInTheDocument();
    expect(await screen.findByText('Aún no tienes psicólogo')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Mis citas' })).not.toBeInTheDocument();
  });

  it('fase 3 y sin suscripción: franjas para nutricionista y psicólogos con «Suscribirme»', async () => {
    fases.fase3 = true;
    vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(null);
    renderTab();

    expect(await screen.findByText('Suscríbete para elegir tu psicólogo')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Suscribirme' })).toHaveLength(2);
    expect(screen.queryByRole('article', { name: 'Valeria Mendoza' })).not.toBeInTheDocument();
  });

  it('administración: pide cita a cualquier nutricionista sin plan («Agendar cita» en cada una)', async () => {
    vi.mocked(useAuth).mockReturnValue({ session: { ...SESSION, profile: { ...SESSION.profile, role: 'admin' } }, loading: false, refresh: vi.fn(async () => {}) });
    renderTab();
    expect(await screen.findByText('Como administración puedes pedir citas a cualquier profesional, sin plan y sin gastar consultas.')).toBeInTheDocument();
    expect(await screen.findByText('Diego Ruiz')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Agendar cita' }).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText('Suscríbete para elegir tu nutricionista')).not.toBeInTheDocument();
  });
});
