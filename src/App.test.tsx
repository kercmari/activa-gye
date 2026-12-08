import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from './App';
import { useAuth } from './auth/AuthContext';
import { DEFAULT_SETTINGS, usePhase } from './auth/SettingsContext';

vi.mock('./auth/AuthContext', () => ({ useAuth: vi.fn(), AuthProvider: ({ children }: { children: unknown }) => children }));
vi.mock('./auth/SettingsContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./auth/SettingsContext')>()),
  usePhase: vi.fn(),
  useSettings: () => ({ settings: DEFAULT_SETTINGS }),
  SettingsProvider: ({ children }: { children: unknown }) => children,
}));
vi.mock('./data', () => ({
  repo: {
    listSectors: vi.fn().mockResolvedValue([]),
    listSports: vi.fn().mockResolvedValue([]),
    searchPlaces: vi.fn().mockResolvedValue([]),
  },
}));

beforeEach(() => {
  vi.mocked(useAuth).mockReturnValue({ session: null, loading: false, refresh: async () => {} } as never);
  vi.mocked(usePhase).mockReturnValue(false);
});

describe('rutas de inicio', () => {
  it('/nutricion muestra la página de Nutrición', () => {
    render(
      <MemoryRouter initialEntries={['/nutricion']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: 'Acompañamiento nutricional' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Empezar mi semana gratis' })).toHaveAttribute('href', '/registro?tipo=paciente');
  });

  it('/ muestra la portada Vitalidad con los dos servicios (fase 3 encendida)', () => {
    vi.mocked(usePhase).mockReturnValue(true);
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Vitalidad para tu cuerpo y tu mente' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Nutricionista/ })).toHaveAttribute('href', '/nutricion');
    expect(screen.getByRole('link', { name: /Psicólogo/ })).toHaveAttribute('href', '/psicologia');
  });

  it('/ con la fase 3 apagada no muestra Psicólogo', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('link', { name: /Psicólogo/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Nutricionista/ })).toHaveAttribute('href', '/nutricion');
  });

  it('/psicologia con la fase 3 encendida muestra la página de Psicología', () => {
    vi.mocked(usePhase).mockReturnValue(true);
    render(
      <MemoryRouter initialEntries={['/psicologia']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Tu bienestar emocional también cuenta' })).toBeInTheDocument();
  });

  it('/psicologia con la fase 3 apagada muestra el candado y no el h1', () => {
    render(
      <MemoryRouter initialEntries={['/psicologia']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('fase-3-bloqueada')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: 'Tu bienestar emocional también cuenta' })).not.toBeInTheDocument();
  });
});
