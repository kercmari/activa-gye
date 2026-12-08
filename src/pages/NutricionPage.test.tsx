import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../auth/AuthContext';
import { usePhase } from '../auth/SettingsContext';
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
  it('sin sesión: un solo botón «Empezar mi semana gratis» al registro de paciente y el enlace «Soy nutricionista»', () => {
    vi.mocked(usePhase).mockReturnValue(true);
    renderPage();
    expect(screen.getByRole('link', { name: 'Empezar mi semana gratis' })).toHaveAttribute('href', '/registro?tipo=paciente');
    expect(screen.getByRole('link', { name: 'Soy nutricionista' })).toHaveAttribute('href', '/registro?tipo=nutricionista');
    expect(screen.queryByRole('link', { name: 'Soy paciente' })).not.toBeInTheDocument();
  });

  it('con sesión: el botón lleva a Hoy y no se ofrece el registro', () => {
    vi.mocked(usePhase).mockReturnValue(true);
    vi.mocked(useAuth).mockReturnValue({ session: { user: { id: '1' }, profile: { role: 'usuario' } } as never, loading: false, refresh: async () => {} });
    renderPage();
    expect(screen.getByRole('link', { name: 'Empezar mi semana gratis' })).toHaveAttribute('href', '/mi-plan/hoy');
    expect(screen.queryByRole('link', { name: 'Soy nutricionista' })).not.toBeInTheDocument();
  });

  it('nutricionista: «Ir a mi panel» a sus solicitudes, sin semana gratis', () => {
    vi.mocked(usePhase).mockReturnValue(true);
    vi.mocked(useAuth).mockReturnValue({ session: { user: { id: '1' }, profile: { role: 'nutricionista' } } as never, loading: false, refresh: async () => {} });
    renderPage();
    expect(screen.getByRole('link', { name: 'Ir a mi panel' })).toHaveAttribute('href', '/nutri/solicitudes');
    expect(screen.queryByRole('link', { name: 'Empezar mi semana gratis' })).not.toBeInTheDocument();
  });

  it('psicólogo: «Ir a mi panel» a sus citas', () => {
    vi.mocked(usePhase).mockReturnValue(true);
    vi.mocked(useAuth).mockReturnValue({ session: { user: { id: '1' }, profile: { role: 'psicologo' } } as never, loading: false, refresh: async () => {} });
    renderPage();
    expect(screen.getByRole('link', { name: 'Ir a mi panel' })).toHaveAttribute('href', '/psico');
  });

  it('va al grano: sin pasos «Cómo funciona» ni cajas repetidas', () => {
    vi.mocked(usePhase).mockReturnValue(true);
    const { container } = renderPage();
    expect(screen.queryByRole('heading', { name: 'Cómo funciona' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Para nutricionistas' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Empieza tu semana gratis' })).not.toBeInTheDocument();
    expect(container.querySelectorAll('a[href="/registro?tipo=paciente"]')).toHaveLength(1);
    expect(screen.getByRole('note')).toHaveTextContent('No da diagnósticos ni consejos automáticos.');
  });
});
