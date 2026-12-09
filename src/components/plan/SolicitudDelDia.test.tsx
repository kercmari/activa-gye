import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo, type CareRequest, type NutritionistCard, type Psychologist } from '../../data';
import { usePhase } from '../../auth/SettingsContext';
import SolicitudDelDia from './SolicitudDelDia';

vi.mock('../../auth/SettingsContext', () => ({ usePhase: vi.fn() }));
vi.mock('./fechasPlan', async (orig) => ({ ...(await orig<typeof import('./fechasPlan')>()), todayGuayaquil: () => '2026-12-05' }));
vi.mock('../../data', () => ({
  repo: {
    getMyCareRequest: vi.fn(),
    sendCareMessage: vi.fn(),
    listNutritionists: vi.fn(),
    requestNutritionist: vi.fn(),
    listPsychologists: vi.fn(),
    requestAppointment: vi.fn(),
  },
}));

const DIA = '2026-12-07';
const PREFIJO = 'Para el Lunes, 7 de diciembre de 2026: ';

function solicitud(over: Partial<CareRequest> = {}): CareRequest {
  return {
    id: 's1', patient_id: 'pac-1', nutritionist_id: 'n2', status: 'aceptada', message: 'Hola', nutritionist_name: 'Nutri Dos',
    origin: 'plataforma', created_at: '2026-11-01T00:00:00Z', accepted_at: '2026-11-02T00:00:00Z', closed_at: null,
    ...over,
  };
}
const nutri = (id: string, full_name: string): NutritionistCard => ({ id, full_name, avatar_url: null, specialty: null, years_experience: null, bio: null, has_room: true });
const psico = (id: string, full_name: string): Psychologist => ({ id, full_name, avatar_url: null, specialty: null, years_experience: null, bio: null, appointments_done: 0 });

function renderBloque(dia = DIA) {
  render(
    <MemoryRouter initialEntries={['/mi-plan/agenda']}>
      <Routes>
        <Route path="/mi-plan/agenda" element={<SolicitudDelDia dia={dia} />} />
        <Route path="/solicitudes/:id" element={<p>Chat de la solicitud</p>} />
        <Route path="/citas/:id" element={<p>Chat de la cita</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(usePhase).mockReturnValue(false);
  vi.mocked(repo.getMyCareRequest).mockResolvedValue(solicitud());
  vi.mocked(repo.sendCareMessage).mockResolvedValue(undefined);
  vi.mocked(repo.listNutritionists).mockResolvedValue([nutri('n2', 'Nutri Dos'), nutri('n3', 'Nutri Tres')]);
  vi.mocked(repo.requestNutritionist).mockResolvedValue('s9');
  vi.mocked(repo.listPsychologists).mockResolvedValue([psico('p1', 'Psico Uno')]);
  vi.mocked(repo.requestAppointment).mockResolvedValue({ id: 'c7' } as never);
});

async function opciones() {
  const select = await screen.findByLabelText('Profesional');
  return Array.from(select.querySelectorAll('option')).map((o) => o.textContent);
}

describe('SolicitudDelDia', () => {
  it('muestra el título y el enlace a mis solicitudes', async () => {
    renderBloque();
    expect(screen.getByRole('heading', { name: 'Pedir a un profesional para este día' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver mis solicitudes' })).toHaveAttribute('href', '/solicitudes');
    await screen.findByLabelText('Profesional');
  });

  it('con nutricionista: lo ofrece como «tu nutricionista», escribe en su chat con la fecha y va al hilo', async () => {
    const user = userEvent.setup();
    renderBloque();
    expect(await opciones()).toEqual(['Elige un profesional', 'Nutri Dos · tu nutricionista']);
    await user.type(screen.getByLabelText('Mensaje'), 'Quiero un almuerzo ligero');
    await user.click(screen.getByRole('button', { name: 'Solicitar' }));
    expect(await screen.findByText('Chat de la solicitud')).toBeInTheDocument();
    expect(repo.sendCareMessage).toHaveBeenCalledWith('s1', `${PREFIJO}Quiero un almuerzo ligero`);
  });

  it('sin nutricionista: elige uno de la lista, «Solicitar» lo pide con el mensaje y va al hilo nuevo', async () => {
    vi.mocked(repo.getMyCareRequest).mockResolvedValue(null);
    const user = userEvent.setup();
    renderBloque();
    expect(await opciones()).toEqual(['Elige un profesional', 'Nutri Dos · Nutricionista', 'Nutri Tres · Nutricionista']);
    await user.selectOptions(screen.getByLabelText('Profesional'), 'nutri:n3');
    await user.type(screen.getByLabelText('Mensaje'), 'Quiero bajar de peso');
    await user.click(screen.getByRole('button', { name: 'Solicitar' }));
    expect(await screen.findByText('Chat de la solicitud')).toBeInTheDocument();
    expect(repo.requestNutritionist).toHaveBeenCalledWith('n3', `${PREFIJO}Quiero bajar de peso`);
  });

  it('con la fase 3 y un día desde mañana: elige un psicólogo y pide la cita de ese día', async () => {
    vi.mocked(usePhase).mockReturnValue(true);
    const user = userEvent.setup();
    renderBloque();
    expect(await opciones()).toContain('Psico Uno · Psicólogo');
    await user.selectOptions(screen.getByLabelText('Profesional'), 'psico:p1');
    await user.selectOptions(screen.getByLabelText('Horario'), 'tarde');
    await user.type(screen.getByLabelText('Mensaje'), 'Me siento con ansiedad');
    await user.click(screen.getByRole('button', { name: 'Solicitar' }));
    expect(await screen.findByText('Chat de la cita')).toBeInTheDocument();
    expect(repo.requestAppointment).toHaveBeenCalledWith({
      professionalId: 'p1', kind: 'psicologia', date: DIA, slot: 'tarde', mode: 'online', message: 'Me siento con ansiedad',
    });
  });

  it('hoy no ofrece psicólogos (la cita se pide desde mañana) ni con la fase 3 apagada', async () => {
    vi.mocked(usePhase).mockReturnValue(true);
    renderBloque('2026-12-05');
    expect(await opciones()).not.toContain('Psico Uno · Psicólogo');
    expect(repo.listPsychologists).not.toHaveBeenCalled();
  });

  it('sin profesional elegido o con mensaje corto no envía y muestra los errores', async () => {
    vi.mocked(repo.getMyCareRequest).mockResolvedValue(null);
    const user = userEvent.setup();
    renderBloque();
    await screen.findByLabelText('Profesional');
    await user.type(screen.getByLabelText('Mensaje'), 'corto');
    await user.click(screen.getByRole('button', { name: 'Solicitar' }));
    expect(screen.getByText('Elige un profesional.')).toBeInTheDocument();
    expect(screen.getByText('Escribe entre 10 y 1000 caracteres.')).toBeInTheDocument();
    expect(repo.requestNutritionist).not.toHaveBeenCalled();
  });

  it('si el servidor falla muestra el error en role="alert"', async () => {
    vi.mocked(repo.sendCareMessage).mockRejectedValue(new Error('Sin conexión'));
    const user = userEvent.setup();
    renderBloque();
    await user.type(await screen.findByLabelText('Mensaje'), 'Quiero un almuerzo ligero');
    await user.click(screen.getByRole('button', { name: 'Solicitar' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Solicitar' })).toBeEnabled();
  });

  it('sin profesionales disponibles lo dice', async () => {
    vi.mocked(repo.getMyCareRequest).mockResolvedValue(null);
    vi.mocked(repo.listNutritionists).mockResolvedValue([]);
    renderBloque();
    expect(await screen.findByText('Aún no hay profesionales disponibles para elegir.')).toBeInTheDocument();
  });

  it('si la carga falla ofrece reintentar', async () => {
    vi.mocked(repo.listNutritionists).mockRejectedValueOnce(new Error('caída'));
    const user = userEvent.setup();
    renderBloque();
    await user.click(await screen.findByRole('button', { name: /Reintentar/ }));
    await waitFor(() => expect(screen.getByLabelText('Profesional')).toBeInTheDocument());
  });
});
