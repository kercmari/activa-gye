import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo, type CareRequest } from '../../data';
import SolicitudDelDia from './SolicitudDelDia';

vi.mock('../../data', () => ({
  repo: {
    getMyCareRequest: vi.fn(),
    sendCareMessage: vi.fn(),
    listNutritionists: vi.fn(),
    requestNutritionist: vi.fn(),
  },
}));

const DIA = '2026-12-07';
const PREFIJO = 'Para el Lunes, 7 de diciembre de 2026: ';

function solicitud(over: Partial<CareRequest> = {}): CareRequest {
  return {
    id: 's1', patient_id: 'pac-1', nutritionist_id: 'n2', status: 'aceptada', message: 'Hola',
    origin: 'plataforma', created_at: '2026-11-01T00:00:00Z', accepted_at: '2026-11-02T00:00:00Z', closed_at: null,
    ...over,
  };
}

function renderBloque() {
  render(
    <MemoryRouter initialEntries={['/mi-plan/agenda']}>
      <Routes>
        <Route path="/mi-plan/agenda" element={<SolicitudDelDia dia={DIA} />} />
        <Route path="/solicitudes/:id" element={<p>Chat de la solicitud</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(repo.getMyCareRequest).mockResolvedValue(solicitud());
  vi.mocked(repo.sendCareMessage).mockResolvedValue(undefined);
  vi.mocked(repo.listNutritionists).mockResolvedValue([]);
  vi.mocked(repo.requestNutritionist).mockResolvedValue('s9');
});

describe('SolicitudDelDia', () => {
  it('muestra el título, el enlace a mis solicitudes y carga la solicitud', async () => {
    renderBloque();
    expect(screen.getByText('Cargando tu solicitud…')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Pedir a tu nutricionista para este día' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver mis solicitudes' })).toHaveAttribute('href', '/solicitudes');
    expect(repo.getMyCareRequest).toHaveBeenCalledTimes(1);
  });

  it('con nutricionista aceptado envía el mensaje con la fecha y va al chat de la solicitud', async () => {
    const user = userEvent.setup();
    renderBloque();
    await user.type(await screen.findByLabelText('Mensaje para tu nutricionista'), 'Quiero un almuerzo ligero');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    await waitFor(() => expect(repo.sendCareMessage).toHaveBeenCalledWith('s1', `${PREFIJO}Quiero un almuerzo ligero`));
    expect(await screen.findByText('Chat de la solicitud')).toBeInTheDocument();
  });

  it('con abierta dirigida también envía el mensaje a esa solicitud', async () => {
    vi.mocked(repo.getMyCareRequest).mockResolvedValue(solicitud({ status: 'abierta', nutritionist_id: 'n2', accepted_at: null }));
    const user = userEvent.setup();
    renderBloque();
    await user.type(await screen.findByLabelText('Mensaje para tu nutricionista'), 'Cena sin gluten, por favor');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    await waitFor(() => expect(repo.sendCareMessage).toHaveBeenCalledWith('s1', `${PREFIJO}Cena sin gluten, por favor`));
  });

  it('sin solicitud muestra «Elegir nutricionista» y la vitrina con el mensaje inicial', async () => {
    vi.mocked(repo.getMyCareRequest).mockResolvedValue(null);
    vi.mocked(repo.listNutritionists).mockResolvedValue([
      { id: 'n2', full_name: 'Diego Ruiz', avatar_url: null, specialty: null, years_experience: 1, bio: null, has_room: true },
    ]);
    const user = userEvent.setup();
    renderBloque();

    expect(await screen.findByText('Elige a tu nutricionista y cuéntale qué necesitas para este día.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Mensaje para tu nutricionista')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Elegir nutricionista' }));

    expect(await screen.findByRole('heading', { name: 'Elige tu nutricionista' })).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Solicitar a Diego Ruiz' }));
    const area = screen.getByLabelText('Tu mensaje');
    expect(area).toHaveValue(PREFIJO);
    expect(area).toHaveFocus();
  });

  it('con abierta sin dirigir también ofrece elegir nutricionista', async () => {
    vi.mocked(repo.getMyCareRequest).mockResolvedValue(solicitud({ status: 'abierta', nutritionist_id: null, accepted_at: null }));
    renderBloque();
    expect(await screen.findByRole('button', { name: 'Elegir nutricionista' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Mensaje para tu nutricionista')).not.toBeInTheDocument();
  });

  it('con solicitud finalizada ofrece elegir nutricionista', async () => {
    vi.mocked(repo.getMyCareRequest).mockResolvedValue(solicitud({ status: 'finalizada' as CareRequest['status'], closed_at: '2026-11-30T00:00:00Z' }));
    renderBloque();
    expect(await screen.findByRole('button', { name: 'Elegir nutricionista' })).toBeInTheDocument();
  });

  it('un mensaje de menos de 10 caracteres no envía y muestra el error del campo', async () => {
    const user = userEvent.setup();
    renderBloque();
    await user.type(await screen.findByLabelText('Mensaje para tu nutricionista'), '  corto  ');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    expect(screen.getByText('Escribe entre 10 y 1000 caracteres.')).toBeInTheDocument();
    expect(repo.sendCareMessage).not.toHaveBeenCalled();
  });

  it('un mensaje de más de 1000 caracteres no envía', async () => {
    renderBloque();
    fireEvent.change(await screen.findByLabelText('Mensaje para tu nutricionista'), { target: { value: 'a'.repeat(1001) } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    expect(screen.getByText('Escribe entre 10 y 1000 caracteres.')).toBeInTheDocument();
    expect(repo.sendCareMessage).not.toHaveBeenCalled();
  });

  it('si el servidor falla muestra el error en role="alert" y se puede reintentar', async () => {
    vi.mocked(repo.sendCareMessage).mockRejectedValue(new Error('La solicitud ya está cerrada.'));
    const user = userEvent.setup();
    renderBloque();
    await user.type(await screen.findByLabelText('Mensaje para tu nutricionista'), 'Quiero desayuno sin lácteos');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal. Inténtalo de nuevo.');
    expect(screen.getByRole('button', { name: 'Enviar solicitud' })).toBeEnabled();
  });

  it('muestra error con «Reintentar» si no carga la solicitud', async () => {
    vi.mocked(repo.getMyCareRequest).mockRejectedValueOnce(new Error('sin red')).mockResolvedValueOnce(solicitud());
    const user = userEvent.setup();
    renderBloque();
    await user.click(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByLabelText('Mensaje para tu nutricionista')).toBeInTheDocument();
  });
});
