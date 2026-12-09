import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../auth/AuthContext';
import { RequireRole } from '../auth/guards';
import { repo, type Session } from '../data';
import ConfiguracionPage from './ConfiguracionPage';

vi.mock('../auth/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../data', () => ({
  repo: {
    getMyAutoApproval: vi.fn(async () => ({ on: false, reply: null })),
    setMyAutoApproval: vi.fn(),
  },
}));

const sesion = (role: Session['profile']['role']): Session => ({
  user: { id: 'u1', email: 'x@activagye.test' },
  profile: {
    id: 'u1', full_name: 'Prueba', birth_date: null, sex: null, phone: null, sector_id: null,
    goal: null, activity_level: null, role, created_at: '2026-01-01', updated_at: '2026-01-01',
  },
});

function renderRuta(role: Session['profile']['role']) {
  vi.mocked(useAuth).mockReturnValue({ session: sesion(role), loading: false, refresh: async () => {} } as never);
  return render(
    <MemoryRouter initialEntries={['/configuracion']}>
      <Routes>
        <Route element={<RequireRole roles={['nutricionista', 'psicologo', 'admin']} />}>
          <Route path="/configuracion" element={<ConfiguracionPage />} />
        </Route>
        <Route path="/sin-acceso" element={<p>Sin acceso de prueba</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('/configuracion', () => {
  beforeEach(() => {
    vi.mocked(repo.getMyAutoApproval).mockResolvedValue({ on: false, reply: null });
  });

  it('el psicólogo ve la cabecera Configuración y la aprobación automática en la sección Citas', async () => {
    renderRuta('psicologo');
    expect(screen.getByRole('heading', { name: 'Configuración', level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Citas' })).toBeInTheDocument();
    expect(await screen.findByRole('switch', { name: 'Aprobar automáticamente las solicitudes nuevas' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Aprobación automática' })).toBeInTheDocument();
  });

  it('el nutricionista y la admin también entran', () => {
    renderRuta('nutricionista');
    expect(screen.getByRole('heading', { name: 'Configuración', level: 1 })).toBeInTheDocument();
  });

  it('el paciente va a sin-acceso', () => {
    renderRuta('usuario');
    expect(screen.getByText('Sin acceso de prueba')).toBeInTheDocument();
  });
});
