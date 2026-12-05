import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../../auth/AuthContext';
import { repo, type AppointmentMessage, type AppointmentSummary } from '../../data';
import CitaPage from './CitaPage';

vi.mock('../../auth/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../../auth/SettingsContext', () => ({ usePhase: vi.fn(() => true) }));
vi.mock('../../data', () => ({
  repo: {
    getAppointment: vi.fn(),
    listAppointmentMessages: vi.fn(),
    respondAppointment: vi.fn(),
    cancelAppointment: vi.fn(),
    sendAppointmentMessage: vi.fn(),
  },
}));


const CITA_PENDIENTE: AppointmentSummary = {
  id: 'c1', patient_id: 'pac1', professional_id: 'pro1', kind: 'psicologia',
  preferred_date: '2030-06-10', slot: 'tarde', mode: 'online', status: 'pendiente',
  scheduled_at: null, cancelled_by: null, created_at: '2030-06-01T10:00:00.000Z', updated_at: '2030-06-01T10:00:00.000Z',
  other_name: 'Ana Paz', other_avatar_url: null, my_role: 'profesional', last_message_at: null, unread: 0,
};

const MENSAJE_SOLICITUD: AppointmentMessage = {
  id: 'm1', appointment_id: 'c1', sender_id: 'pac1', body: 'Quisiera una primera cita', event: 'solicitud',
  is_auto: false, created_at: '2030-06-01T10:00:00.000Z',
};

const MENSAJE_AUTO: AppointmentMessage = {
  id: 'm2', appointment_id: 'c1', sender_id: 'pro1', body: '¡Hola! Tu cita quedó confirmada.', event: null,
  is_auto: true, created_at: '2030-06-01T10:05:00.000Z',
};

function error(code: string, message: string) {
  return Object.assign(new Error(message), { name: 'AppError', code });
}

function sesion(userId: string) {
  return { session: { user: { id: userId, email: 'x@example.com' }, profile: {} }, loading: false, refresh: vi.fn() } as unknown as ReturnType<typeof useAuth>;
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/citas/c1']}>
      <Routes>
        <Route path="/citas/:id" element={<CitaPage />} />
        <Route path="/" element={<p>Inicio de prueba</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('CitaPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue(sesion('pro1'));
    vi.mocked(repo.getAppointment).mockResolvedValue({ ...CITA_PENDIENTE });
    vi.mocked(repo.listAppointmentMessages).mockResolvedValue([MENSAJE_SOLICITUD]);
    vi.mocked(repo.respondAppointment).mockResolvedValue(undefined);
    vi.mocked(repo.cancelAppointment).mockResolvedValue(undefined);
    vi.mocked(repo.sendAppointmentMessage).mockResolvedValue({ ...MENSAJE_SOLICITUD, id: 'm9', sender_id: 'pro1' });
  });

  it('muestra «No tienes acceso» a quien no es parte de la cita', async () => {
    vi.mocked(repo.getAppointment).mockRejectedValue(error('NO_PERMITIDO', 'No tienes acceso a esta cita.'));
    renderPage();
    expect(await screen.findByRole('heading', { name: 'No tienes acceso' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/');
  });

  it('el profesional aprueba con la fecha y la hora por defecto (franja tarde = 15:00)', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Aprobar' }));

    expect(screen.getByLabelText('Fecha')).toHaveValue('2030-06-10');
    expect(screen.getByLabelText('Hora')).toHaveValue('15:00');

    await user.type(screen.getByLabelText(/Mensaje para tu paciente/), 'Enlace: meet.example/abc');
    await user.click(screen.getByRole('button', { name: 'Confirmar aprobación' }));

    await waitFor(() => expect(repo.respondAppointment).toHaveBeenCalledWith('c1', true, 'Enlace: meet.example/abc', new Date('2030-06-10T15:00:00').toISOString()));
  });

  it('la franja mañana trae 9:00 por defecto', async () => {
    vi.mocked(repo.getAppointment).mockResolvedValue({ ...CITA_PENDIENTE, slot: 'manana' });
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Aprobar' }));
    expect(screen.getByLabelText('Hora')).toHaveValue('09:00');
  });

  it('aprobar exige un mensaje y una fecha futura', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Aprobar' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar aprobación' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Escribe un mensaje de 3 a 1000 caracteres.');

    await user.clear(screen.getByLabelText('Fecha'));
    await user.type(screen.getByLabelText(/Mensaje para tu paciente/), 'Hola');
    await user.click(screen.getByRole('button', { name: 'Confirmar aprobación' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Elige la fecha y la hora de la cita.');
    expect(repo.respondAppointment).not.toHaveBeenCalled();
  });

  it('rechazar pide un mensaje obligatorio y lo envía', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Rechazar' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar rechazo' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Escribe un mensaje de 3 a 1000 caracteres.');
    expect(repo.respondAppointment).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/Motivo o mensaje/), 'Ese día no atiendo');
    await user.click(screen.getByRole('button', { name: 'Confirmar rechazo' }));
    await waitFor(() => expect(repo.respondAppointment).toHaveBeenCalledWith('c1', false, 'Ese día no atiendo', null));
  });

  it('el paciente cancela con mensaje y confirmación', async () => {
    vi.mocked(useAuth).mockReturnValue(sesion('pac1'));
    vi.mocked(repo.getAppointment).mockResolvedValue({ ...CITA_PENDIENTE, my_role: 'paciente', other_name: 'Dr. Pérez' });
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Cancelar cita' }));
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(await screen.findByText('Escribe un mensaje de 3 a 1000 caracteres.')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Motivo de la cancelación/), 'Me surgió un viaje');
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    await user.click(await screen.findByRole('button', { name: 'Sí, cancelar cita' }));

    await waitFor(() => expect(repo.cancelAppointment).toHaveBeenCalledWith('c1', 'Me surgió un viaje'));
  });

  it('envía un mensaje y valida que no esté vacío', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Enviar' }));
    expect(await screen.findByText('Escribe un mensaje de 1 a 1000 caracteres.')).toBeInTheDocument();
    expect(repo.sendAppointmentMessage).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Escribe un mensaje'), '  Hola, ¿a qué hora?  ');
    await user.click(screen.getByRole('button', { name: 'Enviar' }));
    await waitFor(() => expect(repo.sendAppointmentMessage).toHaveBeenCalledWith('c1', 'Hola, ¿a qué hora?'));
  });

  it('con la cita rechazada el chat queda cerrado', async () => {
    vi.mocked(repo.getAppointment).mockResolvedValue({ ...CITA_PENDIENTE, status: 'rechazada', my_role: 'paciente' });
    renderPage();
    expect(await screen.findByText('Esta conversación está cerrada.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Escribe un mensaje')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancelar cita' })).not.toBeInTheDocument();
  });

  it('muestra la etiqueta «Respuesta automática» en los mensajes automáticos', async () => {
    vi.mocked(repo.listAppointmentMessages).mockResolvedValue([MENSAJE_SOLICITUD, MENSAJE_AUTO]);
    renderPage();
    expect(await screen.findByText('Respuesta automática')).toBeInTheDocument();
    expect(screen.getByText('¡Hola! Tu cita quedó confirmada.')).toBeInTheDocument();
  });

  it('vuelve a cargar el chat al volver a la pestaña y deja de escuchar al salir', async () => {
    const { unmount } = renderPage();
    await screen.findByText('Quisiera una primera cita');
    // Espera a que termine la carga inicial (el botón deja de decir «Actualizando…») antes de contar.
    await screen.findByRole('button', { name: 'Actualizar' });
    const antes = vi.mocked(repo.listAppointmentMessages).mock.calls.length;

    await act(async () => {
      Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await waitFor(() => expect(repo.listAppointmentMessages).toHaveBeenCalledTimes(antes + 1));

    unmount();
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(repo.listAppointmentMessages).toHaveBeenCalledTimes(antes + 1);
  });

  it('error al cargar: muestra el mensaje y «Reintentar» vuelve a intentarlo', async () => {
    vi.mocked(repo.getAppointment).mockRejectedValueOnce(error('RED', 'Sin conexión con el servidor.'));
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText('Sin conexión con el servidor.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Quisiera una primera cita')).toBeInTheDocument();
  });
});
