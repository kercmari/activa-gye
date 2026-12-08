import { render, screen, within } from '@testing-library/react';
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

  it('los pasos nuevos: comprobante con foto o PDF en Mi plan → Plan y pagos, y activación por la administradora', () => {
    const { container } = render(<DatosTransferencia />);
    const pasos = container.querySelector('ol') as HTMLElement;
    const items = within(pasos).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[1]).toHaveTextContent(
      'En Mi plan → Plan y pagos sube la foto o el PDF del comprobante y escribe su número.',
    );
    expect(items[2]).toHaveTextContent(
      'La administradora confirma el pago y se activa tu plan con tu nutricionista.',
    );
  });

  it('muestra los datos de la cuenta de demostración', () => {
    render(<DatosTransferencia />);
    expect(screen.getByText(CUENTA_DEMO.numero)).toBeInTheDocument();
    expect(screen.getByText(CUENTA_DEMO.titular)).toBeInTheDocument();
    expect(screen.getByText(CUENTA_DEMO.ruc)).toBeInTheDocument();
  });
});
