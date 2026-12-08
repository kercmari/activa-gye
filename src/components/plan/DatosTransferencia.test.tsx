import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import DatosTransferencia, { CUENTA_DEMO } from './DatosTransferencia';

describe('DatosTransferencia (cómo pagar)', () => {
  it('muestra la etiqueta «Datos de demostración»', () => {
    render(<DatosTransferencia />);
    expect(screen.getByText('Datos de demostración')).toBeInTheDocument();
  });

  it('muestra el monto en el título cuando se pasa', () => {
    render(<DatosTransferencia monto="$25,00" />);
    expect(screen.getByRole('heading', { name: 'Transfiere $25,00 a esta cuenta' })).toBeInTheDocument();
  });

  it('sin monto muestra el título genérico', () => {
    render(<DatosTransferencia />);
    expect(screen.getByRole('heading', { name: 'Transfiere a esta cuenta' })).toBeInTheDocument();
  });

  it('muestra los datos de la cuenta de demostración', () => {
    render(<DatosTransferencia />);
    expect(screen.getByText(CUENTA_DEMO.numero)).toBeInTheDocument();
    expect(screen.getByText(CUENTA_DEMO.titular)).toBeInTheDocument();
    expect(screen.getByText(CUENTA_DEMO.ruc)).toBeInTheDocument();
  });
});
