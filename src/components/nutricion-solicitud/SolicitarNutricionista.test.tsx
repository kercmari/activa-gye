import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError, repo } from '../../data';
import SolicitarNutricionista from './SolicitarNutricionista';

vi.mock('../../data', () => ({
  repo: { requestNutritionist: vi.fn() },
  AppError: class AppError extends Error {
    code: string;
    constructor(code: string, message: string) {
      super(message);
      this.code = code;
      this.name = 'AppError';
    }
  },
}));

const NUTRI = { id: 'n2', full_name: 'Diego Ruiz' };

function renderDialogo(onDone = vi.fn()) {
  render(
    <MemoryRouter initialEntries={['/mi-panel']}>
      <Routes>
        <Route path="/mi-panel" element={<SolicitarNutricionista nutri={NUTRI} onDone={onDone} />} />
        <Route path="/solicitudes/:id" element={<p>Chat de la solicitud</p>} />
      </Routes>
    </MemoryRouter>,
  );
  return { onDone };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(repo.requestNutritionist).mockResolvedValue('s9');
});

describe('SolicitarNutricionista', () => {
  it('abre con el nombre del nutricionista, la ayuda y el foco en el mensaje', () => {
    renderDialogo();

    expect(screen.getByRole('dialog', { name: 'Solicitar a Diego Ruiz' })).toBeInTheDocument();
    expect(screen.getByText('Cuéntale qué quieres lograr o el detalle de tu problema.')).toBeInTheDocument();
    expect(screen.getByLabelText('Tu mensaje')).toHaveFocus();
  });

  it('valida: menos de 10 caracteres no envía', async () => {
    const user = userEvent.setup();
    renderDialogo();

    await user.type(screen.getByLabelText('Tu mensaje'), '  corto  ');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    expect(screen.getByText('Escribe entre 10 y 1000 caracteres.')).toBeInTheDocument();
    expect(repo.requestNutritionist).not.toHaveBeenCalled();
  });

  it('valida: más de 1000 caracteres no envía', async () => {
    renderDialogo();
    // fireEvent: escribir 1001 caracteres con user-event es lento.
    fireEvent.change(screen.getByLabelText('Tu mensaje'), { target: { value: 'a'.repeat(1001) } });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    expect(screen.getByText('Escribe entre 10 y 1000 caracteres.')).toBeInTheDocument();
    expect(repo.requestNutritionist).not.toHaveBeenCalled();
  });

  it('envía el mensaje recortado y navega a /solicitudes/<id>', async () => {
    const user = userEvent.setup();
    const { onDone } = renderDialogo();

    await user.type(screen.getByLabelText('Tu mensaje'), '  Quiero bajar de peso sin dejar de entrenar  ');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    await waitFor(() => expect(repo.requestNutritionist).toHaveBeenCalledWith('n2', 'Quiero bajar de peso sin dejar de entrenar'));
    expect(await screen.findByText('Chat de la solicitud')).toBeInTheDocument();
    expect(onDone).toHaveBeenCalled();
  });

  it('muestra el error del servidor, deja el diálogo abierto y no navega', async () => {
    vi.mocked(repo.requestNutritionist).mockRejectedValueOnce(new AppError('NUTRI_SIN_CUPO', 'Este nutricionista ya no tiene cupo.'));
    const user = userEvent.setup();
    const { onDone } = renderDialogo();

    await user.type(screen.getByLabelText('Tu mensaje'), 'Quiero bajar de peso');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Este nutricionista ya no tiene cupo.');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar solicitud' })).toBeEnabled();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('un error sin mensaje de la API usa el texto genérico', async () => {
    vi.mocked(repo.requestNutritionist).mockRejectedValueOnce(new Error('boom'));
    const user = userEvent.setup();
    renderDialogo();

    await user.type(screen.getByLabelText('Tu mensaje'), 'Quiero bajar de peso');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal. Inténtalo de nuevo.');
  });

  it('Escape y Cancelar cierran sin enviar', async () => {
    const user = userEvent.setup();
    const { onDone } = renderDialogo();

    await user.keyboard('{Escape}');
    expect(onDone).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onDone).toHaveBeenCalledTimes(2);
    expect(repo.requestNutritionist).not.toHaveBeenCalled();
  });
});
