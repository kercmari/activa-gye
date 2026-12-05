import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePhase } from '../auth/SettingsContext';
import { useAuth } from '../auth/AuthContext';
import PsicologiaPage from './PsicologiaPage';

vi.mock('../auth/AuthContext', () => ({ useAuth: vi.fn() }));

vi.mock('../auth/SettingsContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../auth/SettingsContext')>()),
  usePhase: vi.fn(),
}));

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  vi.mocked(usePhase).mockReturnValue(true);
  vi.mocked(useAuth).mockReturnValue({ session: null, loading: false, refresh: vi.fn(async () => {}) });
});

function renderPage() {
  return render(
    <MemoryRouter>
      <PsicologiaPage />
    </MemoryRouter>,
  );
}

describe('PsicologiaPage (/psicologia)', () => {
  it('con la fase 3 apagada muestra el candado con salida al inicio y no el video', () => {
    vi.mocked(usePhase).mockReturnValue(false);
    const { container } = renderPage();
    expect(screen.getByTestId('fase-3-bloqueada')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/');
    expect(container.querySelector('video')).toBeNull();
    expect(screen.queryByRole('heading', { level: 1, name: 'Tu bienestar emocional también cuenta' })).not.toBeInTheDocument();
  });

  it('muestra el video silenciado con su fuente', () => {
    const { container } = renderPage();
    const video = container.querySelector('video');
    expect(video).not.toBeNull();
    expect(video).toHaveAttribute('src', '/video/psicologia-portada.mp4');
    expect(video).toHaveAttribute('poster', '/video/psicologia-portada.jpg');
    expect(video!.muted).toBe(true);
  });

  it('muestra el botón Empezar en la portada y no la sección «Empieza hoy»', () => {
    renderPage();
    expect(screen.getByRole('button', { name: 'Empezar' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Empieza hoy' })).not.toBeInTheDocument();
  });

  it('sin psicólogos con cuenta no inventa perfiles: dice «Pronto disponible»', async () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Psicólogos disponibles' })).toBeInTheDocument();
    expect(await screen.findByText('Aún no hay psicólogos disponibles para pedir una cita.')).toBeInTheDocument();
    expect(screen.queryByText('Perfiles de demostración')).not.toBeInTheDocument();
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    expect(document.querySelector('a[href*="wa.me"]')).toBeNull();
  });

  it('sin sesión, la franja invita a suscribirse para agendar', async () => {
    renderPage();
    expect(await screen.findByText('Elige tu psicólogo y agenda citas con tu suscripción')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Suscríbete para agendar' })).toHaveAttribute('href', '/registro?tipo=paciente');
  });

  it('Empezar baja al listado y le da foco', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Empezar' }));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    expect(document.getElementById('psicologos')).toHaveFocus();
  });

  it('el rótulo Psicología no usa el azul de marca', () => {
    const { container } = renderPage();
    const eyebrow = container.querySelector('p.eyebrow');
    expect(eyebrow).toHaveTextContent('Psicología');
    expect(eyebrow?.className).not.toContain('text-brand-blue');
  });

  it('enlace de vuelta al inicio', () => {
    renderPage();
    expect(screen.getByRole('link', { name: '← Volver al inicio' })).toHaveAttribute('href', '/');
  });
});
