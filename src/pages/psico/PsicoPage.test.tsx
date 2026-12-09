import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../../auth/AuthContext';
import { usePhase } from '../../auth/SettingsContext';
import { RequireRole } from '../../auth/guards';
import { repo, type Session } from '../../data';
import PsicoPage from './PsicoPage';

vi.mock('../../auth/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../../auth/SettingsContext', () => ({ usePhase: vi.fn() }));
vi.mock('../../data', () => ({
  repo: {
    listMyAppointments: vi.fn(async () => []),
    getMyAutoApproval: vi.fn(async () => ({ on: false, reply: null })),
    setMyAutoApproval: vi.fn(),
  },
}));

const sesion = (role: Session['profile']['role']): Session => ({
  user: { id: 'u1', email: 'x@activagye.test' },
  profile: {
    id: 'u1', full_name: 'Psicóloga Prueba', birth_date: null, sex: null, phone: null, sector_id: null,
    goal: null, activity_level: null, role, created_at: '2026-01-01', updated_at: '2026-01-01',
  },
});

function renderRuta(role: Session['profile']['role']) {
  vi.mocked(useAuth).mockReturnValue({ session: sesion(role), loading: false, refresh: async () => {} } as never);
  return render(
    <MemoryRouter initialEntries={['/psico']}>
      <Routes>
        <Route element={<RequireRole roles={['psicologo']} />}>
          <Route path="/psico" element={<PsicoPage />} />
        </Route>
        <Route path="/sin-acceso" element={<p>Sin acceso de prueba</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('/psico', () => {
  beforeEach(() => {
    vi.mocked(usePhase).mockReturnValue(true);
    vi.mocked(repo.listMyAppointments).mockResolvedValue([]);
  });

  it('otro rol (nutricionista) va a sin-acceso', () => {
    renderRuta('nutricionista');
    expect(screen.getByText('Sin acceso de prueba')).toBeInTheDocument();
  });

  it('con la fase 3 apagada muestra el aviso de próximamente, sin listas', () => {
    vi.mocked(usePhase).mockReturnValue(false);
    renderRuta('psicologo');
    expect(screen.getByTestId('fase-3-bloqueada')).toBeInTheDocument();
    expect(screen.queryByText('Solicitudes')).not.toBeInTheDocument();
  });

  it('el psicólogo con la fase 3 encendida ve sus citas, sin la aprobación automática (está en Configuración)', async () => {
    renderRuta('psicologo');
    expect(screen.getByRole('heading', { name: 'Mis citas' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Por responder' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^Por responder/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: /^Próximas/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^Pasadas/ })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Aprobación automática' })).not.toBeInTheDocument();
  });
});
