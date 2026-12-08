import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo, AppError } from '../../data';
import { addDays } from '../../lib/dates';
import { todayGuayaquil } from '../plan/fechasPlan';
import AgendarCita from './AgendarCita';
import { useAuth } from '../../auth/AuthContext';

/** Un día válido: dentro de 1 a 60 días desde hoy en Guayaquil. */
const FECHA = addDays(todayGuayaquil(), 5);

vi.mock('../../auth/AuthContext', () => ({ useAuth: vi.fn(() => ({ session: null, loading: false, refresh: async () => {} })) }));
vi.mock('../../data', () => ({
  repo: { requestAppointment: vi.fn(), getMyConsultBalance: vi.fn() },
  AppError: class AppError extends Error {
    code: string;
    constructor(code: string, message: string) {
      super(message);
      this.code = code;
      this.name = 'AppError';
    }
  },
}));

const onDone = vi.fn();

/** Elige un día en el calendario (pasa al mes siguiente si hace falta). */
function elegirDia(iso: string) {
  let boton = document.querySelector<HTMLButtonElement>(`button[data-date="${iso}"]`);
  if (!boton) {
    fireEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }));
    boton = document.querySelector<HTMLButtonElement>(`button[data-date="${iso}"]`);
  }
  fireEvent.click(boton!);
}

function renderDialog() {
  return render(
    <MemoryRouter initialEntries={['/mi-panel']}>
      <Routes>
        <Route path="/mi-panel" element={<AgendarCita profesional={{ id: 'psi-1', full_name: 'Valeria Mendoza' }} tipo="psicologia" onDone={onDone} />} />
        <Route path="/citas/:id" element={<p>Chat de la cita</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

const CON_SALDO = { left: 2, quota: 4, period_end: '2099-01-15T00:00:00Z' };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(repo.getMyConsultBalance).mockResolvedValue(CON_SALDO);
});

describe('AgendarCita', () => {
  it('es un diálogo con calendario (foco en el primer día elegible), fecha limitada y los campos del plan', () => {
    renderDialog();
    expect(screen.getByRole('dialog', { name: 'Pedir cita con Valeria Mendoza' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Día preferido' })).toBeInTheDocument();
    const manana = addDays(todayGuayaquil(), 1);
    expect(document.activeElement).toBe(document.querySelector(`button[data-date="${manana}"]`));
    const hoy = document.querySelector(`button[data-date="${todayGuayaquil()}"]`);
    if (hoy) expect(hoy).toBeDisabled();
    expect(screen.getByLabelText('Franja')).toHaveValue('manana');
    expect(screen.getByRole('option', { name: 'Tarde (14:00–18:00)' })).toBeInTheDocument();
    expect(screen.getByLabelText('Modalidad')).toHaveValue('online');
  });

  it('sin día elegido no envía; al elegir uno lo muestra', async () => {
    const user = userEvent.setup();
    renderDialog();
    expect(await screen.findByText('Te quedan 2 consultas este mes')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Mensaje'), 'Hola, necesito ayuda');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    expect(screen.getByText('Elige un día desde mañana y hasta dentro de 60 días.')).toBeInTheDocument();
    expect(repo.requestAppointment).not.toHaveBeenCalled();
    elegirDia(FECHA);
    expect(screen.getByText(/^Elegiste: /)).toBeInTheDocument();
  });

  it('valida la fecha y el mensaje antes de enviar', async () => {
    const user = userEvent.setup();
    renderDialog();
    expect(await screen.findByText('Te quedan 2 consultas este mes')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Mensaje'), 'ab');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    expect(screen.getByText('Elige un día desde mañana y hasta dentro de 60 días.')).toBeInTheDocument();
    expect(screen.getByText('Escribe entre 3 y 1000 caracteres.')).toBeInTheDocument();
    expect(repo.requestAppointment).not.toHaveBeenCalled();
  });

  it('envía la solicitud y navega al chat de la cita', async () => {
    const user = userEvent.setup();
    vi.mocked(repo.requestAppointment).mockResolvedValue({ id: 'c9' } as Awaited<ReturnType<typeof repo.requestAppointment>>);
    renderDialog();
    expect(await screen.findByText('Te quedan 2 consultas este mes')).toBeInTheDocument();
    elegirDia(FECHA);
    await user.selectOptions(screen.getByLabelText('Franja'), 'tarde');
    await user.selectOptions(screen.getByLabelText('Modalidad'), 'presencial');
    await user.type(screen.getByLabelText('Mensaje'), '  Ansiedad antes de exámenes  ');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    expect(repo.requestAppointment).toHaveBeenCalledWith({
      professionalId: 'psi-1',
      kind: 'psicologia',
      date: FECHA,
      slot: 'tarde',
      mode: 'presencial',
      message: 'Ansiedad antes de exámenes',
    });
    expect(await screen.findByText('Chat de la cita')).toBeInTheDocument();
    expect(onDone).toHaveBeenCalled();
  });

  it('muestra el error del servidor y deja reintentar', async () => {
    const user = userEvent.setup();
    vi.mocked(repo.requestAppointment).mockRejectedValue(new AppError('CITA_LIMITE', 'Ya tienes una cita pendiente con este profesional.'));
    renderDialog();
    expect(await screen.findByText('Te quedan 2 consultas este mes')).toBeInTheDocument();
    elegirDia(FECHA);
    await user.type(screen.getByLabelText('Mensaje'), 'Hola, necesito ayuda');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Ya tienes una cita pendiente con este profesional.');
    expect(screen.getByRole('button', { name: 'Enviar solicitud' })).toBeEnabled();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('Escape y Cancelar cierran el diálogo', async () => {
    const user = userEvent.setup();
    renderDialog();
    await user.keyboard('{Escape}');
    expect(onDone).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onDone).toHaveBeenCalledTimes(2);
  });

  it('no envía dos veces con doble clic', async () => {
    const user = userEvent.setup();
    vi.mocked(repo.requestAppointment).mockReturnValue(new Promise(() => {}));
    renderDialog();
    expect(await screen.findByText('Te quedan 2 consultas este mes')).toBeInTheDocument();
    elegirDia(FECHA);
    await user.type(screen.getByLabelText('Mensaje'), 'Hola, necesito ayuda');
    await user.dblClick(screen.getByRole('button', { name: 'Enviar solicitud' }));
    await waitFor(() => expect(repo.requestAppointment).toHaveBeenCalledTimes(1));
  });

  it('muestra «Te quedan N consultas este mes» y en singular «1 consulta»', async () => {
    vi.mocked(repo.getMyConsultBalance).mockResolvedValueOnce({ ...CON_SALDO, left: 1 });
    renderDialog();
    expect(await screen.findByText('Te quedan 1 consulta este mes')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar solicitud' })).toBeEnabled();
  });

  it('con 0 consultas muestra el texto, deja el botón deshabilitado y el enlace «Ver planes»', async () => {
    vi.mocked(repo.getMyConsultBalance).mockResolvedValueOnce({ ...CON_SALDO, left: 0 });
    renderDialog();
    expect(await screen.findByText('Ya usaste las consultas de tu plan este mes.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar solicitud' })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Ver planes' })).toHaveAttribute('href', '/mi-plan/suscripcion');
  });

  it('sin plan activo (saldo null) muestra el aviso, el enlace y no deja enviar', async () => {
    vi.mocked(repo.getMyConsultBalance).mockResolvedValueOnce(null);
    renderDialog();
    expect(await screen.findByText('Necesitas un plan activo para pedir una cita.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar solicitud' })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Ver planes' })).toBeInTheDocument();
  });

  it('si el servidor responde SIN_CONSULTAS muestra el texto de 0 consultas', async () => {
    const user = userEvent.setup();
    vi.mocked(repo.requestAppointment).mockRejectedValue(new AppError('SIN_CONSULTAS', 'Ya usaste las consultas de tu plan este mes.'));
    renderDialog();
    elegirDia(FECHA);
    await user.type(screen.getByLabelText('Mensaje'), 'Hola, necesito ayuda');
    await screen.findByText('Te quedan 2 consultas este mes');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    expect(await screen.findByText('Ya usaste las consultas de tu plan este mes.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar solicitud' })).toBeDisabled();
  });

  it('error al cargar el saldo muestra Reintentar y lo vuelve a pedir', async () => {
    const user = userEvent.setup();
    vi.mocked(repo.getMyConsultBalance).mockRejectedValueOnce(new Error('Falla de red'));
    renderDialog();
    await user.click(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Te quedan 2 consultas este mes')).toBeInTheDocument();
    expect(repo.getMyConsultBalance).toHaveBeenCalledTimes(2);
  });

  it('la administración pide sin plan: no consulta consultas y deja enviar', async () => {
    vi.mocked(useAuth).mockReturnValue({ session: { user: { id: 'a1', email: 'a@x' }, profile: { role: 'admin' } } as never, loading: false, refresh: async () => {} });
    vi.mocked(repo.requestAppointment).mockResolvedValue({ id: 'c5' } as Awaited<ReturnType<typeof repo.requestAppointment>>);
    const user = userEvent.setup();
    renderDialog();
    expect(await screen.findByText('Administración: sin plan y sin gastar consultas')).toBeInTheDocument();
    expect(repo.getMyConsultBalance).not.toHaveBeenCalled();
    elegirDia(FECHA);
    await user.type(screen.getByLabelText('Mensaje'), 'Cita de prueba');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    expect(await screen.findByText('Chat de la cita')).toBeInTheDocument();
  });
});
