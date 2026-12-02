import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BarraProgreso } from './BarraProgreso';

describe('BarraProgreso (recetas)', () => {
  it('expone role progressbar con aria-valuenow, min y max correctos', () => {
    render(<BarraProgreso restantes={3} total={8} etiqueta="Recetas disponibles" />);
    const barra = screen.getByRole('progressbar', { name: 'Recetas disponibles' });
    expect(barra).toHaveAttribute('aria-valuenow', '3');
    expect(barra).toHaveAttribute('aria-valuemin', '0');
    expect(barra).toHaveAttribute('aria-valuemax', '8');
  });

  it('con cupo 0 no muestra barra', () => {
    render(<BarraProgreso restantes={0} total={0} etiqueta="Recetas disponibles" />);
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('el relleno queda en su estado final X/Y (sin esperar a la animación)', () => {
    const { container } = render(<BarraProgreso restantes={2} total={4} etiqueta="Recetas disponibles" />);
    const relleno = container.querySelector('[role="progressbar"] > div') as HTMLElement;
    expect(relleno.style.transform).toBe('scaleX(0.5)');
  });
});
