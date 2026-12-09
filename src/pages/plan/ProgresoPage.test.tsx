import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo, type DailyCheckin, type Session, type Trial, type TrialDay } from '../../data';
import { useAuth } from '../../auth/AuthContext';
import { usePhase } from '../../auth/SettingsContext';
import ProgresoPage from './ProgresoPage';

vi.mock('../../auth/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../../auth/SettingsContext', () => ({ usePhase: vi.fn(() => false) }));
vi.mock('../../components/panel/CalendarioTab', () => ({ default: () => <p>Calendario del plan</p> }));
vi.mock('../../data', () => ({
  repo: {
    listCheckins: vi.fn(),
    getMyTrial: vi.fn(),
    setTrialItemDone: vi.fn(),
  },
}));

const SESSION = {
  user: { id: 'u1', email: 'ana@activagye.test' },
  profile: { id: 'u1', full_name: 'Ana Pérez' },
} as unknown as Session;

function dia(n: number, done: number, total: number, completado = false): TrialDay {
  return {
    day_number: n,
    unlocked: n <= 2,
    unlocked_on: n <= 2 ? '2026-11-21' : null,
    completed_at: completado ? '2026-11-20T12:00:00Z' : null,
    items_total: total,
    items_done: done,
    items: [],
  };
}

const TRIAL: Trial = {
  template_name: 'Plantilla de muestra',
  template_status: 'borrador',
  author_name: 'Nutricionista',
  kcal_target: 1800,
  portion_factor: 1,
  started_on: '2026-11-19',
  today: '2026-11-21',
  current_day: 2,
  finished: false,
  days: [dia(1, 3, 4, true), dia(2, 1, 4), ...[3, 4, 5, 6, 7].map((n) => dia(n, 0, 0))],
};

const CHECKINS: DailyCheckin[] = [
  { id: 'c1', checkin_date: '2026-11-19', mood: 3, weight_kg: 70, water_glasses: 4, note: null, created_at: '2026-11-19T10:00:00Z' },
  { id: 'c2', checkin_date: '2026-11-20', mood: 4, weight_kg: 69.5, water_glasses: 6, note: 'Buen día', created_at: '2026-11-20T10:00:00Z' },
  { id: 'c3', checkin_date: '2026-11-21', mood: 5, weight_kg: 69.2, water_glasses: 8, note: null, created_at: '2026-11-21T10:00:00Z' },
];

function renderPage(ruta = '/mi-plan/progreso') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <ProgresoPage />
      <UbicacionActual />
    </MemoryRouter>,
  );
}

/** Muestra la query actual para comprobar que la pestaña se guarda en ?seccion=. */
function UbicacionActual() {
  const { search } = useLocation();
  return <p data-testid="ubicacion">{search}</p>;
}

beforeEach(() => {
  vi.mocked(useAuth).mockReturnValue({ session: SESSION, loading: false, refresh: vi.fn(async () => {}) });
  vi.mocked(repo.listCheckins).mockResolvedValue(CHECKINS);
  vi.mocked(repo.getMyTrial).mockResolvedValue(TRIAL);
  vi.mocked(usePhase).mockReturnValue(false);
});

describe('ProgresoPage', () => {
  it('por defecto abre «Resumen» con los 2 gráficos; «Mis registros» muestra la tabla directamente', async () => {
    const { container } = renderPage();
    await waitFor(() => expect(container.querySelectorAll('svg[data-chart]')).toHaveLength(2));
    expect(container.querySelector('svg[data-chart="Ánimo"]')).not.toBeNull();
    expect(container.querySelector('svg[data-chart="Peso"]')).not.toBeNull();
    // Ya no se registran vasos de agua: no hay gráfico ni columna de agua.
    expect(container.querySelector('svg[data-chart="Agua"]')).toBeNull();
    expect(screen.getByRole('tab', { name: 'Resumen' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByRole('table', { name: 'Tus registros diarios' })).not.toBeInTheDocument();
    // Sin desplegables: no hay botones «Ver…».
    expect(screen.queryByRole('button', { name: /^Ver / })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Mis registros' }));
    expect(screen.getByRole('tab', { name: 'Mis registros' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('table', { name: 'Tus registros diarios' })).toBeInTheDocument();
    expect(screen.getByText('Buen día')).toBeInTheDocument();
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('?seccion=registros');
  });

  it('?seccion=registros abre directamente la pestaña «Mis registros»', async () => {
    renderPage('/mi-plan/progreso?seccion=registros');
    expect(await screen.findByRole('table', { name: 'Tus registros diarios' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Mis registros' })).toHaveAttribute('aria-selected', 'true');
  });

  it('muestra el resumen con el cambio de peso y el cumplimiento', async () => {
    renderPage();
    expect(await screen.findByText('−0,8 kg')).toBeInTheDocument();
    // Actividades: 3 + 1 hechas de 4 + 4 = 50%.
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByText('1 de 7')).toBeInTheDocument();
    // Ánimo promedio (3 + 4 + 5) / 3 = 4 → «Bien».
    expect(screen.getByText(/Bien/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Día 1: 3 de 4 actividades' })).toBeInTheDocument();
  });

  it('sin registros muestra el vacío con enlace a Hoy y sin cambio de peso', async () => {
    vi.mocked(repo.listCheckins).mockResolvedValue([]);
    renderPage();
    expect(screen.queryByText('Peso')).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole('tab', { name: 'Mis registros' }));
    expect(screen.getByText(/Aún no tienes registros/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dinos cómo te sientes en Hoy' })).toHaveAttribute('href', '/mi-plan/hoy');
    expect(screen.queryByRole('table', { name: 'Tus registros diarios' })).not.toBeInTheDocument();
  });

  it('muestra cargando mientras llegan los datos', () => {
    vi.mocked(repo.listCheckins).mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('Cargando tu progreso…');
  });

  it('error de registros con Reintentar', async () => {
    vi.mocked(repo.listCheckins).mockRejectedValueOnce(new Error('x'));
    renderPage('/mi-plan/progreso?seccion=registros');
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal. Inténtalo de nuevo.');
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  it('con la fase 2 la pestaña «Mi plan nutricional» muestra el calendario directamente', async () => {
    vi.mocked(usePhase).mockReturnValue(true);
    renderPage();
    fireEvent.click(await screen.findByRole('tab', { name: 'Mi plan nutricional' }));
    expect(screen.getByRole('heading', { name: 'Tu plan con tu nutricionista' })).toBeInTheDocument();
    expect(screen.getByText('Calendario del plan')).toBeInTheDocument();
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('?seccion=plan');
    expect(screen.queryByRole('button', { name: /^Ver / })).not.toBeInTheDocument();
  });

  it('sin la fase 2 no hay pestaña «Mi plan nutricional»', async () => {
    renderPage();
    expect(await screen.findByRole('tab', { name: 'Resumen' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Mi plan nutricional' })).not.toBeInTheDocument();
    expect(screen.queryByText('Calendario del plan')).not.toBeInTheDocument();
  });
});
