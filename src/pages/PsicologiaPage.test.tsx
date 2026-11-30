import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePhase } from '../auth/SettingsContext';
import PsicologiaPage from './PsicologiaPage';

vi.mock('../auth/SettingsContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../auth/SettingsContext')>()),
  usePhase: vi.fn(),
}));

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  vi.mocked(usePhase).mockReturnValue(true);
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

  it('oculta las tarjetas hasta pulsar Empezar y luego muestra 6', () => {
    renderPage();
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    expect(screen.queryByRole('heading', { name: 'Psicólogos disponibles' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Empezar' }));

    expect(screen.getByRole('heading', { name: 'Psicólogos disponibles' })).toBeInTheDocument();
    expect(screen.getByText('Perfiles de demostración')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(6);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it('enlace de vuelta al inicio', () => {
    renderPage();
    expect(screen.getByRole('link', { name: '← Volver al inicio' })).toHaveAttribute('href', '/');
  });
});
