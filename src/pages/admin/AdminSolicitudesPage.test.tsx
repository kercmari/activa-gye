import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { repo, type AdminCareRequestRow } from '../../data';
import { usePhase } from '../../auth/SettingsContext';
import AdminSolicitudesPage from './AdminSolicitudesPage';

vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { id: 'adm', email: 'adm@activagye.test' }, profile: { role: 'admin', manages_phases: false } },
    loading: false,
    refresh: async () => {},
  }),
}));
vi.mock('../../auth/SettingsContext', () => ({ usePhase: vi.fn() }));
vi.mock('../../data', () => ({
  repo: {
    adminListCareRequests: vi.fn(),
    adminSubscriptionsOverview: vi.fn(),
    adminPendingNutritionists: vi.fn(),
  },
}));

const FILA: AdminCareRequestRow = {
  id: 's1',
  status: 'abierta',
  patient_name: 'Ana Pérez',
  nutritionist_name: 'Lucía Vera',
  last_message: 'Quiero bajar de peso en tres meses',
  last_at: '2026-12-04T15:00:00.000Z',
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/solicitudes']}>
      <AdminSolicitudesPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.mocked(usePhase).mockReturnValue(true);
  vi.mocked(repo.adminListCareRequests).mockReset();
  vi.mocked(repo.adminListCareRequests).mockResolvedValue([FILA]);
  vi.mocked(repo.adminSubscriptionsOverview).mockResolvedValue({ pending: [] } as never);
  vi.mocked(repo.adminPendingNutritionists).mockResolvedValue([]);
});

describe('AdminSolicitudesPage', () => {
  it('lista paciente, nutricionista, estado, último mensaje y «Abrir chat» hacia el hilo', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Solicitudes de nutricionista' })).toBeInTheDocument();
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.getByText('Nutricionista: Lucía Vera')).toBeInTheDocument();
    expect(screen.getByText('Estado: Abierta')).toBeInTheDocument();
    expect(screen.getByText('“Quiero bajar de peso en tres meses”')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir chat' })).toHaveAttribute('href', '/solicitudes/s1');
    expect(screen.queryByRole('button', { name: 'Aceptar' })).not.toBeInTheDocument();
  });

  it('sin solicitudes muestra el estado vacío', async () => {
    vi.mocked(repo.adminListCareRequests).mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText('No hay solicitudes de nutricionista por ahora.')).toBeInTheDocument();
  });

  it('con error muestra el mensaje y «Reintentar» carga de nuevo', async () => {
    const error = new Error('Sin conexión');
    error.name = 'AppError';
    vi.mocked(repo.adminListCareRequests).mockRejectedValueOnce(error);
    renderPage();

    const alerta = await screen.findByRole('alert');
    expect(within(alerta).getByText('Sin conexión')).toBeInTheDocument();
    await userEvent.click(within(alerta).getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText('Ana Pérez')).toBeInTheDocument();
  });

  it('con la fase 2 apagada no carga ni lista nada: sale con PhaseGate', async () => {
    vi.mocked(usePhase).mockReturnValue(false);
    renderPage();

    expect(await screen.findByTestId('fase-2-bloqueada')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Abrir chat' })).not.toBeInTheDocument();
    expect(repo.adminListCareRequests).not.toHaveBeenCalled();
  });
});
