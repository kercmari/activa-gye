import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo } from '../../data';
import FotoPersona from './FotoPersona';

vi.mock('../../data', () => ({ repo: { avatarUrl: vi.fn() } }));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('FotoPersona', () => {
  it('sin ruta: muestra las iniciales de las dos primeras palabras y no pide URL', () => {
    const { container } = render(<FotoPersona path={null} nombre="valeria de la torre mendoza" className="h-10 w-10" />);
    expect(container.firstChild).toHaveTextContent('VD');
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.firstChild).toHaveClass('h-10', 'w-10', 'overflow-hidden');
    expect(container.querySelector('img')).toBeNull();
    expect(repo.avatarUrl).not.toHaveBeenCalled();
  });

  it('con ruta: pide la URL firmada y muestra la foto real', async () => {
    vi.mocked(repo.avatarUrl).mockResolvedValue('https://fotos.test/u1.jpg?token=1');
    const { container } = render(<FotoPersona path="u1/avatar.jpg" nombre="Diego Ruiz" />);

    await waitFor(() => expect(container.querySelector('img')).toHaveAttribute('src', 'https://fotos.test/u1.jpg?token=1'));
    expect(repo.avatarUrl).toHaveBeenCalledWith('u1/avatar.jpg');
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
    expect(container).not.toHaveTextContent('DR');
  });

  it('si la URL firmada no se obtiene, muestra las iniciales', async () => {
    vi.mocked(repo.avatarUrl).mockRejectedValue(new Error('sin acceso'));
    const { container } = render(<FotoPersona path="u1/avatar.jpg" nombre="Diego Ruiz" />);

    await waitFor(() => expect(container.firstChild).toHaveTextContent('DR'));
    expect(container.querySelector('img')).toBeNull();
  });

  it('si la imagen no carga (onError), vuelve a las iniciales', async () => {
    vi.mocked(repo.avatarUrl).mockResolvedValue('https://fotos.test/roto.jpg');
    const { container } = render(<FotoPersona path="u1/avatar.jpg" nombre="Sofía Lara" />);

    const img = await waitFor(() => {
      const el = container.querySelector('img');
      expect(el).not.toBeNull();
      return el as HTMLImageElement;
    });
    fireEvent.error(img);

    expect(container.querySelector('img')).toBeNull();
    expect(container.firstChild).toHaveTextContent('SL');
  });

  it('nombre de una sola palabra: una inicial en mayúscula', () => {
    const { container } = render(<FotoPersona path={undefined} nombre="  ana  " />);
    expect(container.firstChild).toHaveTextContent(/^A$/);
    expect(screen.queryByRole('img')).toBeNull();
  });
});
