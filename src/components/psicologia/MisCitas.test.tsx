import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo, type AppointmentSummary } from '../../data';
import { usePhase } from '../../auth/SettingsContext';
import MisCitas from './MisCitas';

vi.mock('../../data', () => ({ repo: { listMyAppointments: vi.fn() } }));
vi.mock('../../auth/SettingsContext', () => ({ usePhase: vi.fn() }));

const base: AppointmentSummary = {
  id: 'c1', patient_id: 'u1', professional_id: 'psi-1', kind: 'psicologia', preferred_date: '2099-01-15',
  slot: 'manana', mode: 'online', status: 'pendiente', scheduled_at: null, cancelled_by: null,
  created_at: '2026-12-01T10:00:00Z', updated_at: '2026-12-01T10:00:00Z',
  other_name: 'Valeria Mendoza', other_avatar_url: null, my_role: 'paciente', last_message_at: null, unread: 0,
};

function fases(f2: boolean, f3: boolean) {
  vi.mocked(usePhase).mockImplementation((n) => (n === 2 ? f2 : n === 3 ? f3 : true));
}

function renderCitas() {
  return render(
    <MemoryRouter>
      <MisCitas />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  fases(true, true);
});

describe('MisCitas', () => {
  it('muestra «Cargando» mientras carga', () => {
    vi.mocked(repo.listMyAppointments).mockReturnValue(new Promise(() => {}));
    renderCitas();
    expect(screen.getByText('Cargando tus citas…')).toBeInTheDocument();
  });

  it('sin citas: «Aún no tienes citas.»', async () => {
    vi.mocked(repo.listMyAppointments).mockResolvedValue([]);
    renderCitas();
    expect(await screen.findByText('Aún no tienes citas.')).toBeInTheDocument();
  });

  it('error con «Reintentar»', async () => {
    vi.mocked(repo.listMyAppointments).mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce([base]);
    renderCitas();
    const reintentar = await screen.findByRole('button', { name: 'Reintentar' });
    await userEvent.setup().click(reintentar);
    expect(await screen.findByText('Valeria Mendoza')).toBeInTheDocument();
  });

  it('aprobada: muestra la fecha aprobada en lugar del día preferido', async () => {
    vi.mocked(repo.listMyAppointments).mockResolvedValue([{ ...base, status: 'aprobada', scheduled_at: '2099-01-15T15:00:00Z' }]);
    renderCitas();
    expect(await screen.findByText(/Aprobada · /)).toBeInTheDocument();
    expect(screen.queryByText(/Día preferido/)).not.toBeInTheDocument();
  });

  it('cada fila tiene profesional, tipo, estado, enlace al chat y mensajes nuevos', async () => {
    vi.mocked(repo.listMyAppointments).mockResolvedValue([{ ...base, unread: 2 }]);
    renderCitas();
    expect(await screen.findByText('Valeria Mendoza')).toBeInTheDocument();
    expect(screen.getByText(/Psicología · Día preferido: .*mañana · Pendiente/)).toBeInTheDocument();
    expect(screen.getByText('2 mensajes nuevos')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir chat' })).toHaveAttribute('href', '/citas/c1');
  });

  it('con la fase 3 apagada no muestra citas de psicología; con la fase 2 apagada, tampoco las de nutrición', async () => {
    vi.mocked(repo.listMyAppointments).mockResolvedValue([
      base,
      { ...base, id: 'c2', kind: 'nutricion', other_name: 'Carla Vélez' },
    ]);
    fases(true, false);
    const { unmount } = renderCitas();
    expect(await screen.findByText('Carla Vélez')).toBeInTheDocument();
    expect(screen.queryByText('Valeria Mendoza')).not.toBeInTheDocument();
    unmount();

    fases(false, true);
    renderCitas();
    expect(await screen.findByText('Valeria Mendoza')).toBeInTheDocument();
    expect(screen.queryByText('Carla Vélez')).not.toBeInTheDocument();
  });
});
