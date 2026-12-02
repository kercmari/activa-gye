import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NumeroQueSube } from './NumeroQueSube';
import { CheckDibujado } from './CheckDibujado';
import { Crossfade } from './Crossfade';

describe('NumeroQueSube (racha)', () => {
  it('muestra el número final exacto con reducir movimiento (por defecto en pruebas)', () => {
    const { container, rerender } = render(<NumeroQueSube valor={2} />);
    expect(container).toHaveTextContent('2');
    rerender(<NumeroQueSube valor={5} />);
    expect(container.textContent).toBe('5');
  });
});

describe('CheckDibujado', () => {
  it('renderiza la marca como SVG oculto para lectores de pantalla y sin tween con reducir movimiento', () => {
    const { container } = render(<CheckDibujado animar />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    const trazo = container.querySelector('path') as SVGPathElement;
    expect(trazo.getAttribute('stroke-dashoffset')).toBe('0');
  });
});

describe('Crossfade', () => {
  it('muestra su contenido sin cambiarlo', () => {
    render(
      <Crossfade>
        <p>Comprobante enviado</p>
      </Crossfade>,
    );
    expect(screen.getByText('Comprobante enviado')).toBeVisible();
  });
});
