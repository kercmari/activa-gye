import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ScrollTrigger } from '../../lib/motion';
import EscenaInicio from './EscenaInicio';

const originalMatchMedia = window.matchMedia;

/** Simula un navegador: `matches` decide qué queries coinciden. */
function simularMedia(coincide: (query: string) => boolean) {
  window.matchMedia = (query: string) =>
    ({ matches: coincide(query), media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false }) as MediaQueryList;
}

function escena() {
  return (
    <EscenaInicio>
      <section>
        <div data-portada="medio">video</div>
        <div data-escena="marco">marco</div>
        <div data-escena="texto">
          <h1>Vitalidad para tu cuerpo y tu mente</h1>
          <button type="button">Comenzar</button>
        </div>
      </section>
      <section data-escena="servicios" id="servicios">
        <h2>Elige tu servicio</h2>
        <a href="/nutricion" data-escena="tarjeta" aria-label="Nutricionista: ir a Nutrición">
          Nutricionista
        </a>
        <a href="/psicologia" data-escena="tarjeta" aria-label="Psicólogo: ir a Psicología">
          Psicólogo
        </a>
      </section>
    </EscenaInicio>
  );
}

afterEach(() => {
  window.matchMedia = originalMatchMedia;
});

describe('EscenaInicio', () => {
  it('pone data-escena="escena" en la raíz y deja los hijos iguales, en orden', () => {
    const { container } = render(escena());
    const raiz = container.firstElementChild;
    expect(raiz).toHaveAttribute('data-escena', 'escena');
    expect(raiz?.children).toHaveLength(2);
    expect(screen.getByRole('heading', { level: 1, name: 'Vitalidad para tu cuerpo y tu mente' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Comenzar' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Elige tu servicio' })).toBeInTheDocument();
  });

  it('con reducir movimiento no crea ningún ScrollTrigger y todo queda visible', () => {
    simularMedia(() => false);
    render(escena());
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(screen.getByRole('link', { name: 'Psicólogo: ir a Psicología' })).toHaveAttribute('href', '/psicologia');
  });

  it('con movimiento permitido en md+ fija la portada con pin y lo limpia al desmontar', () => {
    simularMedia((q) => q.includes('no-preference') && q.includes('min-width'));
    const { unmount } = render(escena());
    const pines = ScrollTrigger.getAll().filter((st) => st.pin);
    expect(pines.length).toBeGreaterThan(0);
    unmount();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  it('el halo del filo solo se pone en md+ con movimiento; con reducir movimiento no hay filter', () => {
    const conFiltro = () => {
      const { container, unmount } = render(
        <EscenaInicio>
          <section>
            <div data-escena="filo">
              <div data-escena="marco">marco</div>
            </div>
          </section>
          <section data-escena="servicios" id="servicios">
            <h2>Elige tu servicio</h2>
          </section>
        </EscenaInicio>,
      );
      const filter = container.querySelector<HTMLElement>('[data-escena="filo"]')?.style.filter ?? '';
      unmount();
      return filter;
    };
    simularMedia((q) => q.includes('no-preference') && q.includes('min-width'));
    expect(conFiltro()).toContain('drop-shadow');
    simularMedia(() => false);
    expect(conFiltro()).toBe('');
  });

  it('en móvil no pone pin', () => {
    simularMedia((q) => q.includes('no-preference') && q.includes('max-width'));
    const { unmount } = render(escena());
    expect(ScrollTrigger.getAll().filter((st) => st.pin)).toHaveLength(0);
    unmount();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  it('sin marco ni texto (antes de unir la portada) no falla y sigue mostrando todo', () => {
    simularMedia((q) => q.includes('no-preference') && q.includes('min-width'));
    const { unmount } = render(
      <EscenaInicio>
        <section>
          <h1>Título</h1>
        </section>
        <section data-escena="servicios">
          <a href="/nutricion" data-escena="tarjeta">
            Nutricionista
          </a>
        </section>
      </EscenaInicio>,
    );
    expect(screen.getByRole('heading', { name: 'Título' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nutricionista' })).toHaveAttribute('href', '/nutricion');
    unmount();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });
});
