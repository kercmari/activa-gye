import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo } from '../../data';
import { useAuth } from '../../auth/AuthContext';
import AprobacionAutomatica, { RESPUESTA_POR_DEFECTO, validarRespuesta } from './AprobacionAutomatica';

vi.mock('../../auth/AuthContext', () => ({ useAuth: vi.fn() }));

const conRol = (role: 'nutricionista' | 'psicologo') =>
  vi.mocked(useAuth).mockReturnValue({ session: { user: { id: 'u', email: 'u@t.test' }, profile: { role } } as never, loading: false, refresh: async () => {} });

vi.mock('../../data', () => ({
  repo: {
    getMyAutoApproval: vi.fn(),
    setMyAutoApproval: vi.fn(),
    listMyAppointments: vi.fn(),
  },
}));

describe('validarRespuesta', () => {
  it('exige texto con el interruptor encendido y de 3 a 500 caracteres', () => {
    expect(validarRespuesta(true, '  ')).toMatch(/Escribe la respuesta/);
    expect(validarRespuesta(true, 'ok')).toMatch(/de 3 a 500/);
    expect(validarRespuesta(true, 'hola')).toBeNull();
    expect(validarRespuesta(true, 'a'.repeat(501))).toMatch(/de 3 a 500/);
    expect(validarRespuesta(false, '')).toBeNull();
    expect(validarRespuesta(false, 'ab')).toMatch(/de 3 a 500/);
  });
});

describe('AprobacionAutomatica', () => {
  beforeEach(() => {
    conRol('psicologo');
    vi.mocked(repo.getMyAutoApproval).mockReset();
    vi.mocked(repo.setMyAutoApproval).mockReset();
  });

  it('carga el estado guardado y muestra el texto por defecto si no hay respuesta', async () => {
    vi.mocked(repo.getMyAutoApproval).mockResolvedValue({ on: false, reply: null });
    render(<AprobacionAutomatica />);
    const campo = await screen.findByLabelText('Respuesta automática');
    expect(campo).toHaveValue(RESPUESTA_POR_DEFECTO);
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
    expect(RESPUESTA_POR_DEFECTO).toBe('¡Hola! Tu cita quedó confirmada para el día que elegiste. Si necesitas cambiarla, escríbeme por aquí.');
  });

  it('muestra la respuesta guardada', async () => {
    vi.mocked(repo.getMyAutoApproval).mockResolvedValue({ on: true, reply: 'Te confirmo la cita de la tarde.' });
    render(<AprobacionAutomatica />);
    expect(await screen.findByLabelText('Respuesta automática')).toHaveValue('Te confirmo la cita de la tarde.');
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  });

  it('no guarda con un texto inválido y muestra el error del campo', async () => {
    vi.mocked(repo.getMyAutoApproval).mockResolvedValue({ on: true, reply: 'Hola' });
    const user = userEvent.setup();
    render(<AprobacionAutomatica />);
    const campo = await screen.findByLabelText('Respuesta automática');
    await user.clear(campo);
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(repo.setMyAutoApproval).not.toHaveBeenCalled();
    expect(screen.getByText(/Escribe la respuesta automática/)).toBeInTheDocument();
  });

  it('guarda el interruptor y el texto, y confirma', async () => {
    vi.mocked(repo.getMyAutoApproval).mockResolvedValue({ on: false, reply: null });
    vi.mocked(repo.setMyAutoApproval).mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<AprobacionAutomatica />);
    await screen.findByLabelText('Respuesta automática');
    await user.click(screen.getByRole('switch'));
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(repo.setMyAutoApproval).toHaveBeenCalledWith(true, RESPUESTA_POR_DEFECTO));
    expect(await screen.findByRole('status')).toHaveTextContent('Guardado. Las solicitudes nuevas se aprobarán automáticamente.');
  });

  it('muestra el error si guardar falla', async () => {
    vi.mocked(repo.getMyAutoApproval).mockResolvedValue({ on: false, reply: null });
    vi.mocked(repo.setMyAutoApproval).mockRejectedValue(new Error('x'));
    const user = userEvent.setup();
    render(<AprobacionAutomatica />);
    await screen.findByLabelText('Respuesta automática');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal. Inténtalo de nuevo.');
  });

  it('el nutricionista ve la frase de las solicitudes; el psicólogo no', async () => {
    const frase = 'También acepta sola las solicitudes de pacientes que te elijan, si tienes cupo.';
    vi.mocked(repo.getMyAutoApproval).mockResolvedValue({ on: false, reply: null });
    conRol('psicologo');
    const { unmount } = render(<AprobacionAutomatica />);
    await screen.findByLabelText('Respuesta automática');
    expect(screen.queryByText(frase)).not.toBeInTheDocument();
    unmount();
    conRol('nutricionista');
    render(<AprobacionAutomatica />);
    expect(await screen.findByText(frase)).toBeInTheDocument();
  });

  it('muestra error de carga con Reintentar', async () => {
    vi.mocked(repo.getMyAutoApproval).mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce({ on: false, reply: null });
    const user = userEvent.setup();
    render(<AprobacionAutomatica />);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByLabelText('Respuesta automática')).toBeInTheDocument();
  });
});
