import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Portada from './Portada';

function renderPortada(onBajar?: () => void) {
  return render(
    <Portada medio={<video data-testid="video" src="/video/x.mp4" />} onBajar={onBajar}>
      <h1 data-portada="titulo">Vitalidad para tu cuerpo y tu mente</h1>
      <p data-portada="texto">Frase de prueba.</p>
      <div data-portada="acciones">
        <button type="button">Comenzar</button>
      </div>
    </Portada>,
  );
}

describe('Portada', () => {
  it('el h1 conserva su nombre accesible', () => {
    renderPortada();
    expect(screen.getByRole('heading', { level: 1, name: 'Vitalidad para tu cuerpo y tu mente' })).toBeInTheDocument();
  });

  it('con reducir movimiento (por defecto) nada queda oculto en línea', () => {
    const { container } = renderPortada();
    const marcados = container.querySelectorAll<HTMLElement>('[data-portada]');
    expect(marcados.length).toBeGreaterThanOrEqual(4);
    marcados.forEach((el) => expect(el.style.opacity).not.toBe('0'));
    expect(screen.getByTestId('video').getAttribute('src')).toBe('/video/x.mp4');
  });

  it('la flecha «bajar» tiene nombre y ejecuta onBajar', () => {
    const onBajar = vi.fn();
    renderPortada(onBajar);
    fireEvent.click(screen.getByRole('button', { name: 'Bajar' }));
    expect(onBajar).toHaveBeenCalledTimes(1);
  });

  it('sin onBajar, la flecha baja a la sección siguiente', () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    render(
      <>
        <Portada medio={null}>
          <h1>Título</h1>
        </Portada>
        <section>Siguiente</section>
      </>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Bajar' }));
    expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ block: 'start' }));
  });
});
