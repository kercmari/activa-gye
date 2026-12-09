import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../auth/AuthContext';
import { usePhase } from '../auth/SettingsContext';
import { repo } from '../data';
import MisProfesionalesPage from './MisProfesionalesPage';

vi.mock('../auth/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../auth/SettingsContext', () => ({ usePhase: vi.fn() }));
vi.mock('../components/panel/ProfesionalesTab', () => ({ ProfesionalesPaciente: () => <ul aria-label="Tus profesionales"><li>Lista de profesionales</li></ul> }));
vi.mock('../data', () => ({
  repo: { getMyPatientSubscription: vi.fn() },
}));

const sesion = (role: 'usuario' | 'nutricionista') => ({
  user: { id: 'pac', email: 'x@correo.com' },
  profile: { id: 'pac', full_name: 'Lucía Mora', birth_date: null, sex: null, phone: null, sector_id: null, goal: null, activity_level: null, role, created_at: '', updated_at: '' },
});

const CON_PLAN = { id: 's1', plan_id: 'p1', plan_name: 'Plan básico', monthly_price: 20, status: 'activa', current_period_end: '2099-01-01T00:00:00Z', created_at: '2026-01-01', recipes_left: 4, nutritionist_id: null, nutritionist_name: null };

function renderEn(ruta = '/profesionales') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/profesionales" element={<MisProfesionalesPage />} />
        <Route path="/" element={<p>Inicio de prueba</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(usePhase).mockReturnValue(true);
  vi.mocked(useAuth).mockReturnValue({ session: sesion('usuario') as never, loading: false, refresh: async () => {} });
  vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(CON_PLAN as never);
});

describe('MisProfesionalesPage', () => {
  it('con plan muestra la cabecera «Mis profesionales» y la lista de profesionales', async () => {
    renderEn();
    expect(screen.getByRole('heading', { name: 'Mis profesionales', level: 1 })).toBeInTheDocument();
    expect(await screen.findByText('Lista de profesionales')).toBeInTheDocument();
    // Solo las tarjetas de los elegidos: sin título de sección ni «Mis citas» en esta página.
    expect(screen.getByRole('list', { name: 'Tus profesionales' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Mis citas' })).not.toBeInTheDocument();
    expect(screen.queryByText('Elige tu psicólogo')).not.toBeInTheDocument();
  });

  it('sin plan muestra la tarjeta «Ver planes» y no la lista', async () => {
    vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(null);
    renderEn();
    expect(await screen.findByRole('link', { name: 'Ver planes' })).toHaveAttribute('href', '/mi-plan/suscripcion');
    expect(screen.queryByText('Lista de profesionales')).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Tus profesionales' })).not.toBeInTheDocument();
  });

  it('sin sesión pide ingresar', () => {
    vi.mocked(useAuth).mockReturnValue({ session: null, loading: false, refresh: async () => {} });
    renderEn();
    expect(screen.getByText('Ingresa para ver tus profesionales.')).toBeInTheDocument();
  });
});
