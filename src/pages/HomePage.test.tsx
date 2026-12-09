import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePhase } from '../auth/SettingsContext';
import { useAuth } from '../auth/AuthContext';
import HomePage from './HomePage';

vi.mock('../auth/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../auth/SettingsContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../auth/SettingsContext')>()),
  usePhase: vi.fn(),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  vi.mocked(usePhase).mockReturnValue(true);
  vi.mocked(useAuth).mockReturnValue({ session: null, loading: false, refresh: async () => {} } as never);
});

describe('HomePage (/)', () => {
  it('nutricionista: «Ir a mi panel» y sin «Elige tu servicio» (es para pacientes)', () => {
    vi.mocked(useAuth).mockReturnValue({ session: { user: { id: '1' }, profile: { role: 'nutricionista' } }, loading: false, refresh: async () => {} } as never);
    renderPage();
    expect(screen.getByRole('link', { name: 'Ir a mi panel' })).toHaveAttribute('href', '/nutri/solicitudes');
    expect(screen.queryByRole('button', { name: 'Comenzar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Elige tu servicio' })).not.toBeInTheDocument();
    // Sin flecha «Bajar»: debajo no hay nada a dónde bajar.
    expect(screen.queryByRole('button', { name: 'Bajar' })).not.toBeInTheDocument();
  });

  it('paciente: sigue viendo «Comenzar» y los servicios', () => {
    vi.mocked(useAuth).mockReturnValue({ session: { user: { id: '1' }, profile: { role: 'usuario' } }, loading: false, refresh: async () => {} } as never);
    renderPage();
    expect(screen.getByRole('button', { name: 'Comenzar' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Elige tu servicio' })).toBeInTheDocument();
  });

  it('muestra el h1 «Vitalidad para tu cuerpo y tu mente»', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Vitalidad para tu cuerpo y tu mente' })).toBeInTheDocument();
  });

  it('«Comenzar» baja con scroll suave hasta #servicios', () => {
    const destinos: Element[] = [];
    Element.prototype.scrollIntoView = vi.fn(function (this: Element) {
      destinos.push(this);
    });
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Comenzar' }));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(destinos).toEqual([document.getElementById('servicios')]);
  });

  it('con la fase 3 encendida, las dos tarjetas enlazan a /nutricion y /psicologia', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Nutricionista: ir a Nutrición' })).toHaveAttribute('href', '/nutricion');
    expect(screen.getByRole('link', { name: 'Psicólogo: ir a Psicología' })).toHaveAttribute('href', '/psicologia');
    expect(screen.getByText(/nutricionistas y psicólogos/)).toBeInTheDocument();
  });

  it('envuelve portada y servicios en la escena, con #servicios y cada tarjeta marcados', () => {
    const { container } = renderPage();
    const escena = container.querySelector('[data-escena="escena"]');
    expect(escena).not.toBeNull();
    expect(escena?.querySelector('[data-portada="titulo"]')).not.toBeNull();
    expect(escena?.querySelector('#servicios')).toHaveAttribute('data-escena', 'servicios');
    const tarjetas = container.querySelectorAll('[data-escena="tarjeta"]');
    expect(tarjetas).toHaveLength(2);
    expect(tarjetas[0]).toHaveAttribute('href', '/nutricion');
    expect(tarjetas[1]).toHaveAttribute('href', '/psicologia');
  });

  it('con la fase 3 apagada no hay tarjeta de Psicólogo: solo Nutricionista, centrada en una columna', () => {
    vi.mocked(usePhase).mockReturnValue(false);
    const { container } = renderPage();
    expect(screen.queryByRole('link', { name: 'Psicólogo: ir a Psicología' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Psicolog/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nutricionista: ir a Nutrición' })).toHaveAttribute('href', '/nutricion');
    expect(screen.getByRole('heading', { name: 'Elige tu servicio' })).toBeInTheDocument();
    const grid = screen.getByRole('link', { name: 'Nutricionista: ir a Nutrición' }).parentElement;
    expect(grid).toHaveClass('max-w-md');
    expect(grid).not.toHaveClass('md:grid-cols-2');
    expect(container.textContent).not.toMatch(/psicólogos/);
    expect(screen.getByText('Acompañamiento de nutricionistas para que vivas con más energía y bienestar.')).toBeInTheDocument();
  });
});
