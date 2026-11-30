import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PsicologiaPage from './PsicologiaPage';

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

function renderPage() {
  return render(
    <MemoryRouter>
      <PsicologiaPage />
    </MemoryRouter>,
  );
}

describe('PsicologiaPage (/psicologia)', () => {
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
