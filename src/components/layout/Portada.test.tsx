import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Portada from './Portada';

function renderPortada(onBajar?: () => void, apertura = false) {
  return render(
    <Portada medio={<video data-testid="video" src="/video/x.mp4" />} onBajar={onBajar} apertura={apertura}>
      <h1 data-portada="titulo">Vitalidad para tu cuerpo y tu mente</h1>
      <p data-portada="texto">Frase de prueba.</p>
      <div data-portada="acciones">
        <button type="button">Comenzar</button>
      </div>
    </Portada>,
  );
}

const matchMediaOriginal = window.matchMedia;

/** Simula un sistema SIN «reducir movimiento» (para probar la apertura). */
function conMovimiento() {
  window.matchMedia = ((query: string) => ({
    matches: /prefers-reduced-motion:\s*no-preference/.test(query),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

afterEach(() => {
  window.matchMedia = matchMediaOriginal;
  vi.restoreAllMocks();
});

describe('Portada', () => {
  it('siempre tiene los wrappers marco (medio y velo) y texto (children)', () => {
    const { container } = render(
      <Portada medio={<span data-testid="medio-x" />} velo={<div data-testid="velo-x" />}>
        <h1>Título</h1>
      </Portada>,
    );
    const marco = container.querySelector<HTMLElement>('[data-escena="marco"]');
    const texto = container.querySelector<HTMLElement>('[data-escena="texto"]');
    expect(marco?.querySelector('[data-portada="medio"]')).not.toBeNull();
    expect(marco?.querySelector('[data-testid="velo-x"]')).not.toBeNull();
    expect(texto?.querySelector('h1')).not.toBeNull();
    expect(marco?.contains(texto ?? null)).toBe(false);
  });

  it('el filo estático envuelve al marco (drop-shadow en el wrapper, no en el marco recortado) y no tiene estilo en línea', () => {
    const { container } = render(
      <Portada medio={<span data-testid="medio-x" />}>
        <h1>Título</h1>
      </Portada>,
    );
    const filo = container.querySelector<HTMLElement>('[data-escena="filo"]');
    const marco = container.querySelector<HTMLElement>('[data-escena="marco"]');
    expect(filo).not.toBeNull();
    expect(filo?.contains(marco ?? null)).toBe(true);
    expect(filo?.className).toContain('drop-shadow');
    expect(marco?.className).not.toContain('drop-shadow');
    expect(filo?.style.filter ?? '').toBe('');
    expect(marco?.style.clipPath ?? '').toBe('');
  });

  it('con apertura en true y reducir movimiento, los wrappers existen y nada queda oculto', () => {
    const { container } = renderPortada(undefined, true);
    expect(container.querySelector('[data-escena="marco"]')).not.toBeNull();
    expect(container.querySelector('[data-escena="texto"]')).not.toBeNull();
    container.querySelectorAll<HTMLElement>('[data-portada]').forEach((el) => expect(el.style.opacity).not.toBe('0'));
    expect(container.querySelector<HTMLElement>('[data-portada="medio"]')?.style.clipPath ?? '').toBe('');
  });

  it('con apertura en true y movimiento permitido, salta con tecla y quita sus listeners al desmontar', () => {
    conMovimiento();
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    const { unmount } = renderPortada(undefined, true);

    const agregados = add.mock.calls.map(([tipo]) => tipo);
    expect(agregados).toEqual(expect.arrayContaining(['wheel', 'touchmove', 'keydown', 'click']));

    unmount();
    const quitados = remove.mock.calls.map(([tipo]) => tipo);
    expect(quitados).toEqual(expect.arrayContaining(['wheel', 'touchmove', 'keydown', 'click']));
  });

  it('con apertura en false y movimiento permitido, no se agregan listeners de salto', () => {
    conMovimiento();
    const add = vi.spyOn(window, 'addEventListener');
    renderPortada(undefined, false);
    expect(add.mock.calls.map(([tipo]) => tipo)).not.toContain('wheel');
  });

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
