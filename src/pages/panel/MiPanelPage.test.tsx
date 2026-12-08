import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo, type Session } from '../../data';
import { useAuth } from '../../auth/AuthContext';
import { usePhase } from '../../auth/SettingsContext';
import MiPanelPage from './MiPanelPage';

vi.mock('../../auth/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../../auth/SettingsContext', () => ({ usePhase: vi.fn() }));
vi.mock('../../data', () => ({
  repo: {
    getMyIntake: vi.fn(),
    getIntakePhotoUrl: vi.fn(),
    listMyInvoices: vi.fn(),
    listProgress: vi.fn(),
    listPlanDays: vi.fn(),
    getMyPatientSubscription: vi.fn(),
    getRecipeBalance: vi.fn(),
    listPatientPlans: vi.fn(),
    getMyCareRequest: vi.fn(async () => null),
    listAvailableNutritionists: vi.fn(async () => []),
    getRating: vi.fn(async () => ({ average: null, count: 0 })),
    listReviews: vi.fn(async () => []),
  },
}));

const SESSION: Session = {
  user: { id: 'u1', email: 'ana@activagye.test' },
  profile: {
    id: 'u1', full_name: 'Ana Pérez', birth_date: '2000-05-10', sex: 'femenino', phone: null, sector_id: null,
    goal: null, activity_level: null, role: 'usuario', created_at: '2026-01-01', updated_at: '2026-01-01',
  },
};

function arbol(url: string) {
  return (
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/mi-panel" element={<MiPanelPage />} />
        <Route path="/perfil" element={<p>PANTALLA PERFIL</p>} />
        <Route path="/psico" element={<p>PANEL PSICOLOGO</p>} />
        <Route path="/nutri" element={<p>PANEL NUTRICIONISTA</p>} />
      </Routes>
    </MemoryRouter>
  );
}

function renderAt(url: string) {
  return render(arbol(url));
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  vi.mocked(useAuth).mockReturnValue({ session: SESSION, loading: false, refresh: vi.fn(async () => {}) });
  vi.mocked(usePhase).mockReturnValue(true);
  vi.mocked(repo.getMyIntake).mockResolvedValue(null);
  vi.mocked(repo.getIntakePhotoUrl).mockResolvedValue(null);
  vi.mocked(repo.listMyInvoices).mockResolvedValue([]);
  vi.mocked(repo.listProgress).mockResolvedValue([]);
  vi.mocked(repo.listPlanDays).mockResolvedValue([]);
  vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(null);
  vi.mocked(repo.listPatientPlans).mockResolvedValue([]);
});

describe('MiPanelPage', () => {
  it('abre la pestaña de ?tab=pagos', async () => {
    renderAt('/mi-panel?tab=pagos');

    expect(screen.getByRole('tab', { name: 'Suscripción y pagos' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Mi ficha' })).toHaveAttribute('aria-selected', 'false');
    // Con fase 2 encendida, Pagos ofrece los planes (ronda 14) en vez de quedarse en «No tienes cobros».
    expect(await screen.findByRole('heading', { name: 'Elige tu plan' })).toBeInTheDocument();
    expect(repo.listMyInvoices).toHaveBeenCalled();
    expect(repo.getMyPatientSubscription).toHaveBeenCalled();
  });

  it('con fase 2 apagada solo muestra la pestaña de la ficha', async () => {
    vi.mocked(usePhase).mockReturnValue(false);
    renderAt('/mi-panel?tab=calendario');

    expect(screen.getByRole('tab', { name: 'Mi ficha' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByRole('tab', { name: 'Calendario y progreso' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Suscripción y pagos' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Profesionales' })).not.toBeInTheDocument();
    expect(screen.queryByText('Próximamente')).not.toBeInTheDocument();
    expect(repo.listPlanDays).not.toHaveBeenCalled();
  });

  it('por defecto muestra Mi ficha y saluda por el primer nombre', async () => {
    renderAt('/mi-panel');

    expect(screen.getByRole('heading', { name: 'Hola, Ana' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Mi ficha' })).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByRole('button', { name: 'Guardar mi ficha' })).toBeInTheDocument();
  });

  it('no repite el aviso «Suscribirme»: vive solo en Mi plan → Hoy', async () => {
    renderAt('/mi-panel');

    await screen.findByRole('button', { name: 'Guardar mi ficha' });
    expect(screen.queryByText('¿Quieres seguir con un nutricionista? Elige tu plan y suscríbete.')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Suscribirme' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ver mi solicitud' })).not.toBeInTheDocument();
  });

  it('cambia de pestaña con el teclado; es página principal y no muestra «Volver»', async () => {
    renderAt('/mi-panel');
    await screen.findByRole('button', { name: 'Guardar mi ficha' });

    screen.getByRole('tab', { name: 'Mi ficha' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Calendario y progreso' })).toHaveAttribute('aria-selected', 'true');

    expect(screen.queryByRole('button', { name: /Volver/ })).not.toBeInTheDocument();
  });

  it('?tab=nutricionista abre la pestaña «Profesionales»', async () => {
    renderAt('/mi-panel?tab=nutricionista');

    expect(screen.getByRole('tab', { name: 'Profesionales' })).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByRole('heading', { name: 'Tu nutricionista' })).toBeInTheDocument();
  });

  it('el psicólogo no ve el panel del paciente: va a su panel', async () => {
    vi.mocked(useAuth).mockReturnValue({ session: { ...SESSION, profile: { ...SESSION.profile, role: 'psicologo' } }, loading: false, refresh: vi.fn(async () => {}) });
    renderAt('/mi-panel');
    expect(await screen.findByText('PANEL PSICOLOGO')).toBeInTheDocument();
    expect(screen.queryByText('Mi semana gratis')).not.toBeInTheDocument();
  });

  it('el nutricionista va a su panel', async () => {
    vi.mocked(useAuth).mockReturnValue({ session: { ...SESSION, profile: { ...SESSION.profile, role: 'nutricionista' } }, loading: false, refresh: vi.fn(async () => {}) });
    renderAt('/mi-panel');
    expect(await screen.findByText('PANEL NUTRICIONISTA')).toBeInTheDocument();
  });
});
