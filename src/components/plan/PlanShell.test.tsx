import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import PlanShell from './PlanShell';
import { BottomNav } from './BottomNav';

vi.mock('../../data', () => ({
  repo: { getMyTrial: vi.fn().mockResolvedValue(null) },
}));

describe('BottomNav', () => {
  it('muestra 3 enlaces: Hoy, Progreso y Agenda', () => {
    render(
      <MemoryRouter>
        <BottomNav active="hoy" />
      </MemoryRouter>,
    );
    const nav = screen.getByRole('navigation', { name: 'Secciones de Mi plan' });
    const enlaces = within(nav).getAllByRole('link');
    expect(enlaces.map((a) => a.textContent)).toEqual(['Hoy', 'Progreso', 'Agenda']);
    expect(enlaces.map((a) => a.getAttribute('href'))).toEqual([
      '/mi-plan/hoy',
      '/mi-plan/progreso',
      '/mi-plan/agenda',
    ]);
  });

  it('marca solo la pestaña activa con aria-current', () => {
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
  it('no tiene pestaña Suscripción (la suscripción vive en Agenda y Hoy, con fase 2)', () => {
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
