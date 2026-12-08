import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../auth/AuthContext';
import { usePhase } from '../auth/SettingsContext';
import { MOTION_OK, ScrollTrigger } from '../lib/motion';
import NutricionPage from './NutricionPage';

vi.mock('../auth/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../auth/SettingsContext', () => ({ usePhase: vi.fn() }));

function renderPage() {
  return render(
    <MemoryRouter>
      <NutricionPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.mocked(useAuth).mockReturnValue({ session: null, loading: false, refresh: async () => {} } as never);
});

describe('NutricionPage (/nutricion)', () => {
  it('sin sesión muestra «Soy paciente» y «Soy nutricionista» con sus enlaces exactos', () => {
    vi.mocked(usePhase).mockReturnValue(true);
    renderPage();
    expect(screen.getByRole('link', { name: 'Soy paciente' })).toHaveAttribute('href', '/registro?tipo=paciente');
    expect(screen.getByRole('link', { name: 'Soy nutricionista' })).toHaveAttribute('href', '/registro?tipo=nutricionista');
    expect(screen.queryByRole('link', { name: 'Ir a mi ficha' })).not.toBeInTheDocument();
  });

  it('con sesión muestra «Ir a mi ficha» y no los botones de registro', () => {
    vi.mocked(usePhase).mockReturnValue(true);
    vi.mocked(useAuth).mockReturnValue({ session: { user: { id: '1' }, profile: { role: 'usuario' } } as never, loading: false, refresh: async () => {} });
    renderPage();
    expect(screen.getByRole('link', { name: 'Ir a mi ficha' })).toHaveAttribute('href', '/mi-plan/ficha');
    expect(screen.queryByRole('link', { name: 'Soy paciente' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Soy nutricionista' })).not.toBeInTheDocument();
  });

  it('con fase 2 apagada no muestra «Próximamente» ni los pasos de la fase 2', () => {
    vi.mocked(usePhase).mockReturnValue(false);
    renderPage();
    expect(screen.queryByText('Próximamente')).not.toBeInTheDocument();
    expect(screen.queryByText('Un nutricionista acepta tu solicitud')).not.toBeInTheDocument();
    expect(screen.queryByText('Sigue tu calendario')).not.toBeInTheDocument();
    expect(screen.getByText('Llena tu ficha')).toBeInTheDocument();
  });

  it('con fase 2 encendida muestra los tres pasos sin «Próximamente»', () => {
    vi.mocked(usePhase).mockReturnValue(true);
    renderPage();
    expect(screen.getByText('Un nutricionista acepta tu solicitud')).toBeInTheDocument();
    expect(screen.getByText('Sigue tu calendario')).toBeInTheDocument();
    expect(screen.queryByText('Próximamente')).not.toBeInTheDocument();
  });

  it('con fase 2 apagada hay 1 paso y no hay línea', () => {
    vi.mocked(usePhase).mockReturnValue(false);
    const { container } = renderPage();
    expect(container.querySelectorAll('ol > li')).toHaveLength(1);
    expect(container.querySelector('[data-linea-pasos]')).toBeNull();
  });

  it('con fase 2 encendida hay 3 pasos y una línea decorativa oculta para lectores de pantalla', () => {
    vi.mocked(usePhase).mockReturnValue(true);
    const { container } = renderPage();
    expect(container.querySelectorAll('ol > li')).toHaveLength(3);
    const linea = container.querySelector<HTMLElement>('[data-linea-pasos]');
    expect(linea).not.toBeNull();
    expect(linea).toHaveAttribute('aria-hidden', 'true');
    expect(linea?.textContent).toBe('');
  });

  it('con movimiento permitido dibuja la línea con ScrollTrigger y lo limpia al salir', () => {
    vi.mocked(usePhase).mockReturnValue(true);
    const original = window.matchMedia;
    window.matchMedia = (query: string) =>
      ({ matches: query.includes(MOTION_OK) && query.includes('min-width'), media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false }) as MediaQueryList;
    try {
      const { container, unmount } = renderPage();
      const linea = container.querySelector<HTMLElement>('[data-linea-pasos]');
      expect(linea?.style.transform).toContain('scale');
      expect(ScrollTrigger.getAll().length).toBeGreaterThan(0);
      unmount();
      expect(ScrollTrigger.getAll()).toHaveLength(0);
    } finally {
      window.matchMedia = original;
    }
  });
});
