import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import VerComprobanteAdmin from './VerComprobanteAdmin';

/** Error con nombre AppError: errorMessage muestra su texto. */
function appError(message: string): Error {
  const e = new Error(message);
  e.name = 'AppError';
  return e;
}

const h = vi.hoisted(() => ({
  repo: { getReceiptUrl: vi.fn() },
}));

vi.mock('../../data', () => ({ repo: h.repo }));

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe('VerComprobanteAdmin', () => {
  it('pide la URL firmada con la ruta exacta y la abre en pestaña nueva segura', async () => {
    const user = userEvent.setup();
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    h.repo.getReceiptUrl.mockResolvedValue('https://storage.test/firmada');
    render(<VerComprobanteAdmin path="u-9/f-9.png" />);

    await user.click(screen.getByRole('button', { name: 'Ver comprobante' }));

    await waitFor(() =>
      expect(open).toHaveBeenCalledWith('https://storage.test/firmada', '_blank', 'noopener,noreferrer'),
    );
    expect(h.repo.getReceiptUrl).toHaveBeenCalledWith('u-9/f-9.png');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('si pedir la URL falla muestra el mensaje y no abre nada', async () => {
    const user = userEvent.setup();
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    h.repo.getReceiptUrl.mockRejectedValue(appError('El enlace del comprobante venció'));
    render(<VerComprobanteAdmin path="u-9/f-9.pdf" />);

    await user.click(screen.getByRole('button', { name: 'Ver comprobante' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('El enlace del comprobante venció');
    expect(open).not.toHaveBeenCalled();
  });

  it('un error sin mensaje propio muestra el texto genérico', async () => {
    const user = userEvent.setup();
    h.repo.getReceiptUrl.mockRejectedValue(new Error('boom interno'));
    render(<VerComprobanteAdmin path="u-9/f-9.pdf" />);

    await user.click(screen.getByRole('button', { name: 'Ver comprobante' }));

    const alerta = await screen.findByRole('alert');
    expect(alerta).toBeInTheDocument();
    expect(alerta).not.toHaveTextContent('boom interno');
  });
});
