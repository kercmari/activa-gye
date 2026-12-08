import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import PlanShell from './PlanShell';
import { BottomNav } from './BottomNav';
import { usePhase } from '../../auth/SettingsContext';

vi.mock('../../auth/SettingsContext', () => ({ usePhase: vi.fn(() => true) }));

vi.mock('../../data', () => ({
  repo: { getMyTrial: vi.fn().mockResolvedValue(null) },
}));

describe('BottomNav', () => {
  it('con la fase 2: 5 enlaces, Hoy, Agenda, Progreso, Mi ficha y Plan y pagos', () => {
    vi.mocked(usePhase).mockReturnValue(true);
    render(
      <MemoryRouter>
        <BottomNav active="hoy" />
      </MemoryRouter>,
    );
    const nav = screen.getByRole('navigation', { name: 'Secciones de Mi plan' });
    const enlaces = within(nav).getAllByRole('link');
    expect(enlaces.map((a) => a.textContent)).toEqual(['Hoy', 'Agenda', 'Progreso', 'Mi ficha', 'Plan y pagos']);
    expect(enlaces.map((a) => a.getAttribute('href'))).toEqual([
      '/mi-plan/hoy',
      '/mi-plan/agenda',
      '/mi-plan/progreso',
      '/mi-plan/ficha',
      '/mi-plan/suscripcion',
    ]);
  });

  it('con la fase 2 apagada no aparece «Plan y pagos»', () => {
    vi.mocked(usePhase).mockReturnValue(false);
    render(
      <MemoryRouter>
        <BottomNav active="ficha" />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('link', { name: 'Plan y pagos' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mi ficha' })).toHaveAttribute('aria-current', 'page');
  });

  it('marca solo la pestaña activa con aria-current', () => {
    vi.mocked(usePhase).mockReturnValue(true);
    render(
      <MemoryRouter>
        <BottomNav active="agenda" />
      </MemoryRouter>,
    );
    const activa = screen.getByRole('link', { name: 'Agenda' });
    expect(activa).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Hoy' })).not.toHaveAttribute('aria-current');
    expect(screen.queryByRole('link', { name: 'Guía' })).not.toBeInTheDocument();
  });
});

describe('PlanShell', () => {
  it('no tiene una pestaña «Suscripción» suelta: es «Plan y pagos»', () => {
    render(
      <MemoryRouter initialEntries={['/mi-plan/hoy']}>
        <Routes>
          <Route path="/mi-plan" element={<PlanShell />}>
            <Route path="hoy" element={<p>Hoy</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.queryByRole('link', { name: 'Suscripción' })).not.toBeInTheDocument();
  });

  it('renderiza la barra y la pantalla hija, con Hoy marcada', async () => {
    render(
      <MemoryRouter initialEntries={['/mi-plan/hoy']}>
        <Routes>
          <Route path="/mi-plan" element={<PlanShell />}>
            <Route path="hoy" element={<p>Contenido de hoy</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText('Contenido de hoy')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Hoy' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Progreso' })).not.toHaveAttribute('aria-current');
    expect(screen.queryByRole('link', { name: 'Volver a Mi panel' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Hoy' })).toBeInTheDocument();
  });

  it('el título sigue a la pestaña activa (un solo encabezado)', () => {
    render(
      <MemoryRouter initialEntries={['/mi-plan/agenda']}>
        <Routes>
          <Route path="/mi-plan" element={<PlanShell />}>
            <Route path="agenda" element={<p>Agenda hija</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Agenda' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Mi semana' })).not.toBeInTheDocument();
  });
});
