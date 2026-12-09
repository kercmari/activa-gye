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
  it('por defecto abre «Resumen» con los 2 gráficos; «Mis registros» muestra la lista directamente', async () => {
    const { container } = renderPage();
    await waitFor(() => expect(container.querySelectorAll('svg[data-chart]')).toHaveLength(2));
    expect(container.querySelector('svg[data-chart="Cómo te has sentido"]')).not.toBeNull();
    expect(container.querySelector('svg[data-chart="Tu peso"]')).not.toBeNull();
    // Ya no se registran vasos de agua: no hay gráfico ni columna de agua.
    expect(container.querySelector('svg[data-chart="Agua"]')).toBeNull();
    expect(screen.getByRole('tab', { name: 'Resumen' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByRole('list', { name: 'Tus registros diarios' })).not.toBeInTheDocument();
    // Sin desplegables: no hay botones «Ver…».
    expect(screen.queryByRole('button', { name: /^Ver / })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Mis registros' }));
    expect(screen.getByRole('tab', { name: 'Mis registros' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('list', { name: 'Tus registros diarios' })).toBeInTheDocument();
    expect(screen.getByText('Buen día')).toBeInTheDocument();
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('?seccion=registros');
  });

  it('?seccion=registros abre directamente la pestaña «Mis registros»', async () => {
    renderPage('/mi-plan/progreso?seccion=registros');
    expect(await screen.findByRole('list', { name: 'Tus registros diarios' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Mis registros' })).toHaveAttribute('aria-selected', 'true');
  });

  it('el resumen se lee en frases: días, actividades, ánimo y cambio de peso', async () => {
    renderPage();
    expect(await screen.findByText('1 de 7')).toBeInTheDocument();
    expect(screen.getByText(/Cumpliste/)).toBeInTheDocument();
    // Actividades: 3 + 1 hechas de 4 + 4 = 4 de 8.
    expect(screen.getByText(/Hiciste/)).toBeInTheDocument();
    expect(screen.getByText('4 de 8')).toBeInTheDocument();
    // Ánimo promedio (3 + 4 + 5) / 3 = 4 → «Bien».
    expect(screen.getByText(/Casi siempre te sentiste/)).toBeInTheDocument();
    expect(screen.getByText('Bien')).toBeInTheDocument();
    // Peso: de 70 a 69,2 desde el 19/11.
    expect(screen.getByText('bajó 0,8 kg desde el 19/11')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Días cumplidos de tu semana' })).toHaveAttribute('aria-valuenow', '14');
  });

  it('los 7 días se muestran con leyenda y sin la etiqueta D1 ni la barra «Por día»', async () => {
    renderPage();
    expect(await screen.findByText('Día 1')).toBeInTheDocument();
    expect(screen.getByText('Día 7')).toBeInTheDocument();
    expect(screen.getByText('✓ cumplido · ◐ a medias · ○ pendiente')).toBeInTheDocument();
    // Día 1 cumplido, día 2 a medias, el resto pendiente.
    expect(screen.getByText('cumplido', { selector: 'span.sr-only' })).toBeInTheDocument();
    expect(screen.getByText('a medias', { selector: 'span.sr-only' })).toBeInTheDocument();
    expect(screen.getAllByText('pendiente', { selector: 'span.sr-only' })).toHaveLength(5);
    expect(screen.queryByText('D1')).not.toBeInTheDocument();
    expect(screen.queryByText('Por día')).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /Día 1:/ })).not.toBeInTheDocument();
  });

  it('con un solo peso no hay frase de cambio ni gráfico de peso', async () => {
    vi.mocked(repo.listCheckins).mockResolvedValue([{ ...CHECKINS[0] }, { ...CHECKINS[1], weight_kg: null }]);
    const { container } = renderPage();
    await waitFor(() => expect(container.querySelectorAll('svg[data-chart]')).toHaveLength(1));
    expect(container.querySelector('svg[data-chart="Tu peso"]')).toBeNull();
    expect(screen.queryByText(/bajó|subió|se mantiene/)).not.toBeInTheDocument();
  });

  it('sin registros no hay frase de peso ni gráficos', async () => {
    vi.mocked(repo.listCheckins).mockResolvedValue([]);
    const { container } = renderPage();
    expect(await screen.findByText('Aún no tienes registros de cómo te sientes.')).toBeInTheDocument();
    expect(screen.queryByText(/bajó|subió|se mantiene/)).not.toBeInTheDocument();
    expect(container.querySelectorAll('svg[data-chart]')).toHaveLength(0);
    fireEvent.click(screen.getByRole('tab', { name: 'Mis registros' }));
    expect(screen.getByText(/Aún no tienes registros/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dinos cómo te sientes en Hoy' })).toHaveAttribute('href', '/mi-plan/hoy');
    expect(screen.queryByRole('list', { name: 'Tus registros diarios' })).not.toBeInTheDocument();
  });

  it('«Mis registros» es una lista sin tabla ni ancho mínimo (sin scroll a 360 px)', async () => {
    const { container } = renderPage('/mi-plan/progreso?seccion=registros');
    const lista = await screen.findByRole('list', { name: 'Tus registros diarios' });
    expect(container.querySelector('table')).toBeNull();
    expect(lista.closest('section')?.querySelector('[class*="min-w-"]')).toBeNull();
    expect(lista.querySelectorAll('li')).toHaveLength(3);
    // Sin «4/5»: el ánimo se muestra con su palabra.
    expect(screen.queryByText(/\d\/5/)).not.toBeInTheDocument();
    expect(screen.getByText('Muy bien')).toBeInTheDocument();
    // Enlace para anotar en Hoy, en una línea arriba de la lista.
    expect(screen.getByRole('link', { name: 'Hoy' })).toHaveAttribute('href', '/mi-plan/hoy');
  });

  it('sin semana gratis: «Aún no empiezas» con el botón a Hoy', async () => {
    vi.mocked(repo.getMyTrial).mockResolvedValue(null);
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Aún no empiezas' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Empezar mi semana' })).toHaveAttribute('href', '/mi-plan/hoy');
    expect(screen.queryByText('Tus días')).not.toBeInTheDocument();
  });

  it('error de registros con Reintentar', async () => {
    vi.mocked(repo.listCheckins).mockRejectedValueOnce(new Error('x'));
    renderPage('/mi-plan/progreso?seccion=registros');
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal. Inténtalo de nuevo.');
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  it('muestra cargando mientras llegan los datos', () => {
    vi.mocked(repo.listCheckins).mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('Cargando tu progreso…');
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
