import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import HomePage from './HomePage';

function renderPage() {
  return render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

describe('HomePage (/)', () => {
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

  it('las dos tarjetas enlazan a /nutricion y /psicologia', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Nutricionista: ir a Nutrición' })).toHaveAttribute('href', '/nutricion');
    expect(screen.getByRole('link', { name: 'Psicólogo: ir a Psicología' })).toHaveAttribute('href', '/psicologia');
  });
});
