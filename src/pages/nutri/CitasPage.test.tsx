import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../../auth/AuthContext';
import { usePhase } from '../../auth/SettingsContext';
import { repo, type Session } from '../../data';
import CitasPage from './CitasPage';

vi.mock('../../auth/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../../auth/SettingsContext', () => ({ usePhase: vi.fn() }));
vi.mock('../../data', () => ({
  repo: {
    listMyAppointments: vi.fn(async () => []),
    getMyAutoApproval: vi.fn(async () => ({ on: false, reply: null })),
    setMyAutoApproval: vi.fn(),
  },
}));

const SESSION: Session = {
  user: { id: 'n1', email: 'nutri@activagye.test' },
  profile: {
    id: 'n1', full_name: 'Nutri Prueba', birth_date: null, sex: null, phone: null, sector_id: null,
    goal: null, activity_level: null, role: 'nutricionista', created_at: '2026-01-01', updated_at: '2026-01-01',
  },
};

describe('/nutri/citas', () => {
  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue({ session: SESSION, loading: false, refresh: async () => {} } as never);
    vi.mocked(repo.listMyAppointments).mockResolvedValue([]);
  });

  it('con la fase 2 apagada muestra el aviso y no las listas', () => {
    vi.mocked(usePhase).mockReturnValue(false);
    render(<MemoryRouter><CitasPage /></MemoryRouter>);
    expect(screen.getByTestId('fase-2-bloqueada')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Citas' })).not.toBeInTheDocument();
  });

  it('con la fase 2 encendida muestra las citas del nutricionista, sin la aprobación automática (está en Configuración)', async () => {
    vi.mocked(usePhase).mockReturnValue(true);
    render(<MemoryRouter><CitasPage /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'Por responder' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Aprobación automática' })).not.toBeInTheDocument();
  });
});
