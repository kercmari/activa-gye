import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../../auth/AuthContext';
import { usePhase } from '../../auth/SettingsContext';
import { repo, type CareMessage, type CareThread, type MyThread } from '../../data';
import SolicitudesPage from './SolicitudesPage';
import SolicitudPage from './SolicitudPage';

vi.mock('../../auth/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../../auth/SettingsContext', () => ({ usePhase: vi.fn() }));
vi.mock('../../data', () => ({
  repo: {
    listMyThreads: vi.fn(),
    getMyPatientSubscription: vi.fn(),
    getCareThread: vi.fn(),
    listCareMessages: vi.fn(),
    sendCareMessage: vi.fn(),
    respondCareRequest: vi.fn(),
  },
}));

const sesion = (role: 'usuario' | 'nutricionista' | 'admin', id = 'pac') => ({
  user: { id, email: 'x@correo.com' },
  profile: { id, full_name: 'Lucía Mora', birth_date: null, sex: null, phone: null, sector_id: null, goal: null, activity_level: null, role, created_at: '', updated_at: '' },
});

const HILO: MyThread = {
  type: 'solicitud', id: 'c1', professional_name: 'Mario Vera', professional_role: 'nutricionista',
  status: 'abierta', last_message: 'Quiero bajar de peso', last_at: '2026-12-05T15:00:00Z', link: '/solicitudes/c1',
};

const CARE: CareThread = {
  id: 'c1', status: 'abierta', created_at: '2026-12-05T14:00:00Z',
  patient: { id: 'pac', full_name: 'Lucía Mora', avatar_url: null },
  nutritionist: { id: 'nut', full_name: 'Mario Vera', avatar_url: null },
  can_respond: false, can_write: true,
};

const MENSAJES: CareMessage[] = [
  { id: 'm1', care_request_id: 'c1', sender_id: 'pac', sender_name: 'Lucía Mora', sender_role: 'usuario', body: 'Quiero bajar de peso sin dejar el gimnasio', event: 'solicitud', created_at: '2026-12-05T14:00:00Z' },
];

function renderEn(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/solicitudes" element={<SolicitudesPage />} />
        <Route path="/solicitudes/:id" element={<SolicitudPage />} />
        <Route path="/" element={<p>Inicio de prueba</p>} />
        <Route path="/mi-panel" element={<p>Panel de prueba</p>} />
        <Route path="/ingresar" element={<p>Ingresar de prueba</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

const CON_PLAN = { id: 's1', plan_id: 'p1', plan_name: 'Plan básico', monthly_price: 20, status: 'activa', current_period_end: '2099-01-01T00:00:00Z', created_at: '2026-01-01', recipes_left: 4, nutritionist_id: null, nutritionist_name: null };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(usePhase).mockReturnValue(true);
  vi.mocked(useAuth).mockReturnValue({ session: sesion('usuario') as never, loading: false, refresh: async () => {} });
  vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(CON_PLAN as never);
});

describe('SolicitudesPage (paciente sin plan)', () => {
  it('una sola tarjeta «Aún no tienes mensajes» con «Ver planes»; sin conversaciones ni profesionales', async () => {
    vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(null);
    renderEn('/solicitudes');
    expect(await screen.findByRole('heading', { name: 'Aún no tienes mensajes' })).toBeInTheDocument();
    expect(screen.getByText('Con un plan escribes a tu nutricionista y agendas con un psicólogo.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver planes' })).toHaveAttribute('href', '/mi-plan/suscripcion');
    expect(screen.queryByRole('heading', { name: 'Tus conversaciones' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Mis profesionales' })).toBeInTheDocument();
    expect(screen.queryByText('Aún no has solicitado a ningún profesional.')).not.toBeInTheDocument();
    expect(repo.listMyThreads).not.toHaveBeenCalled();
  });

  it('con la fase 3 apagada solo menciona al nutricionista', async () => {
    vi.mocked(usePhase).mockImplementation((n: number) => n !== 3);
    vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(null);
    renderEn('/solicitudes');
    expect(await screen.findByText('Con un plan escribes a tu nutricionista.')).toBeInTheDocument();
    expect(screen.queryByText(/psicólogo/)).not.toBeInTheDocument();
  });

  it('con plan: solo las conversaciones, sin «Tus profesionales»; enlace «Mis profesionales» en la cabecera', async () => {
    vi.mocked(repo.listMyThreads).mockResolvedValue([]);
    renderEn('/solicitudes');
    expect(await screen.findByText('Aún no tienes conversaciones.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Tus profesionales' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mis profesionales' })).toHaveAttribute('href', '/profesionales');
  });
});

describe('SolicitudesPage (bandeja)', () => {
  it('muestra cargando y luego la lista de solicitudes con su enlace', async () => {
    vi.mocked(repo.listMyThreads).mockResolvedValue([HILO]);
    renderEn('/solicitudes');
    expect(screen.getByText('Cargando tus mensajes…')).toBeInTheDocument();
    const enlace = await screen.findByRole('link', { name: 'Abrir chat con Mario Vera' });
    expect(enlace).toHaveAttribute('href', '/solicitudes/c1');
    expect(within(enlace).getByText('Esperando respuesta')).toBeInTheDocument();
  });

  it('vacío: una línea «Aún no tienes conversaciones.»', async () => {
    vi.mocked(repo.listMyThreads).mockResolvedValue([]);
    renderEn('/solicitudes');
    expect(await screen.findByText('Aún no tienes conversaciones.')).toBeInTheDocument();
  });

  it('error: muestra el mensaje y Reintentar vuelve a cargar', async () => {
    vi.mocked(repo.listMyThreads).mockRejectedValueOnce(new Error('Sin conexión'));
    vi.mocked(repo.listMyThreads).mockResolvedValueOnce([HILO]);
    renderEn('/solicitudes');
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal. Inténtalo de nuevo.');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('link', { name: /Mario Vera/ })).toBeInTheDocument();
  });

  it('con la fase 2 apagada no carga nada y muestra Próximamente', () => {
    vi.mocked(usePhase).mockReturnValue(false);
    renderEn('/solicitudes');
    expect(screen.getByTestId('fase-2-bloqueada')).toBeInTheDocument();
    expect(repo.listMyThreads).not.toHaveBeenCalled();
  });

  it('sin sesión pide ingresar', () => {
    vi.mocked(useAuth).mockReturnValue({ session: null, loading: false, refresh: async () => {} });
    renderEn('/solicitudes');
    expect(screen.getByText('Ingresa para ver tus mensajes.')).toBeInTheDocument();
  });
});

describe('SolicitudPage (chat)', () => {
  it('carga el hilo y los mensajes del paciente', async () => {
    vi.mocked(repo.getCareThread).mockResolvedValue(CARE);
    vi.mocked(repo.listCareMessages).mockResolvedValue(MENSAJES);
    renderEn('/solicitudes/c1');
    expect(await screen.findByText('Quiero bajar de peso sin dejar el gimnasio')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mario Vera' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Aceptar' })).not.toBeInTheDocument();
  });

  it('envía un mensaje y vuelve a cargar el chat', async () => {
    vi.mocked(repo.getCareThread).mockResolvedValue(CARE);
    vi.mocked(repo.listCareMessages).mockResolvedValue(MENSAJES);
    vi.mocked(repo.sendCareMessage).mockResolvedValue();
    renderEn('/solicitudes/c1');
    await screen.findByText('Quiero bajar de peso sin dejar el gimnasio');
    await userEvent.type(screen.getByLabelText('Escribe un mensaje'), 'Gracias');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    await waitFor(() => expect(repo.sendCareMessage).toHaveBeenCalledWith('c1', 'Gracias'));
    await waitFor(() => expect(repo.listCareMessages).toHaveBeenCalledTimes(2));
  });

  it('el nutricionista dirigido ve Aceptar y Rechazar con mensaje', async () => {
    vi.mocked(useAuth).mockReturnValue({ session: sesion('nutricionista', 'nut') as never, loading: false, refresh: async () => {} });
    vi.mocked(repo.getCareThread).mockResolvedValue({ ...CARE, can_respond: true });
    vi.mocked(repo.listCareMessages).mockResolvedValue(MENSAJES);
    vi.mocked(repo.respondCareRequest).mockResolvedValue();
    renderEn('/solicitudes/c1');
    await screen.findByText('Quiero bajar de peso sin dejar el gimnasio');
    await userEvent.type(screen.getByLabelText('Tu mensaje para el paciente'), 'Con gusto te acompaño');
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar' }));
    await waitFor(() => expect(repo.respondCareRequest).toHaveBeenCalledWith('c1', true, 'Con gusto te acompaño'));
  });

  it('cerrada: no deja escribir', async () => {
    vi.mocked(repo.getCareThread).mockResolvedValue({ ...CARE, status: 'cancelada', can_write: false });
    vi.mocked(repo.listCareMessages).mockResolvedValue(MENSAJES);
    renderEn('/solicitudes/c1');
    expect(await screen.findByText('Esta conversación está cerrada.')).toBeInTheDocument();
  });

  it('quien no es participante ve No tienes acceso con salida', async () => {
    vi.mocked(repo.getCareThread).mockRejectedValue(Object.assign(new Error('x'), { code: 'NO_PERMITIDO' }));
    vi.mocked(repo.listCareMessages).mockRejectedValue(Object.assign(new Error('x'), { code: 'NO_PERMITIDO' }));
    renderEn('/solicitudes/c1');
    expect(await screen.findByText('No tienes acceso')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/');
  });

  it('error al cargar: Reintentar', async () => {
    vi.mocked(repo.getCareThread).mockRejectedValueOnce(new Error('Sin conexión'));
    vi.mocked(repo.getCareThread).mockResolvedValue(CARE);
    vi.mocked(repo.listCareMessages).mockResolvedValue(MENSAJES);
    renderEn('/solicitudes/c1');
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Quiero bajar de peso sin dejar el gimnasio')).toBeInTheDocument();
  });

  it('se actualiza al volver a la pestaña y quita el listener al salir', async () => {
    vi.mocked(repo.getCareThread).mockResolvedValue(CARE);
    vi.mocked(repo.listCareMessages).mockResolvedValue(MENSAJES);
    const { unmount } = renderEn('/solicitudes/c1');
    await screen.findByText('Quiero bajar de peso sin dejar el gimnasio');
    const antes = vi.mocked(repo.getCareThread).mock.calls.length;
    fireEvent(document, new Event('visibilitychange'));
    await waitFor(() => expect(vi.mocked(repo.getCareThread).mock.calls.length).toBe(antes + 1));
    const quitar = vi.spyOn(document, 'removeEventListener');
    unmount();
    expect(quitar).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    quitar.mockRestore();
  });

  it('con la fase 2 apagada muestra Próximamente y no carga', () => {
    vi.mocked(usePhase).mockReturnValue(false);
    renderEn('/solicitudes/c1');
    expect(repo.getCareThread).not.toHaveBeenCalled();
  });
});

describe('SolicitudesPage (dos paneles)', () => {
  const HILO_ANA: MyThread = {
    type: 'solicitud', id: 'c2', professional_name: 'Ana Ruiz', professional_role: 'nutricionista',
    status: 'abierta', last_message: 'Hola, ¿cuándo empezamos?', last_at: '2026-12-06T15:00:00Z', link: '/solicitudes/c2',
  };
  const CARE_ANA: CareThread = { ...CARE, id: 'c2', nutritionist: { id: 'nut2', full_name: 'Ana Ruiz', avatar_url: null } };
  const MENSAJES_ANA: CareMessage[] = [
    { id: 'm2', care_request_id: 'c2', sender_id: 'pac', sender_name: 'Lucía Mora', sender_role: 'usuario', body: 'Mensaje para Ana', event: 'solicitud', created_at: '2026-12-06T14:00:00Z' },
  ];

  /** Muestra la ruta y la búsqueda actuales para comprobar la navegación. */
  function Ubicacion() {
    const l = useLocation();
    return <p data-testid="ubicacion">{decodeURIComponent(l.pathname + l.search)}</p>;
  }

  function renderDos(ruta: string) {
    return render(
      <MemoryRouter initialEntries={[ruta]}>
        <Ubicacion />
        <Routes>
          <Route path="/solicitudes" element={<SolicitudesPage />} />
          <Route path="/solicitudes/:id" element={<SolicitudPage />} />
        </Routes>
      </MemoryRouter>,
    );
  }

  /** Simula un navegador: `true` = escritorio (md y más); sin matchMedia cuenta como celular. */
  function pantalla(escritorio: boolean) {
    window.matchMedia = vi.fn().mockImplementation((consulta: string) => ({
      matches: escritorio, media: consulta, onchange: null,
      addEventListener: vi.fn(), removeEventListener: vi.fn(),
      addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;
  }

  beforeEach(() => {
    vi.mocked(repo.listMyThreads).mockResolvedValue([HILO, HILO_ANA]);
    vi.mocked(repo.getCareThread).mockImplementation((id: string) => Promise.resolve(id === 'c2' ? CARE_ANA : CARE) as never);
    vi.mocked(repo.listCareMessages).mockImplementation((id: string) => Promise.resolve(id === 'c2' ? MENSAJES_ANA : MENSAJES) as never);
  });

  afterEach(() => {
    delete (window as { matchMedia?: unknown }).matchMedia;
  });

  it('en escritorio elige el primer chat sin dejar historial y lo muestra a la derecha', async () => {
    pantalla(true);
    renderDos('/solicitudes');
    expect(await screen.findByText('Quiero bajar de peso sin dejar el gimnasio')).toBeInTheDocument();
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/solicitudes?chat=solicitud:c1');
    expect(screen.getByRole('link', { name: 'Abrir chat con Mario Vera' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('link', { name: 'Abrir chat con Ana Ruiz' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('textbox', { name: 'Escribe un mensaje' })).toBeInTheDocument();
  });

  it('?chat=solicitud:<id> muestra ese hilo en el panel', async () => {
    pantalla(true);
    renderDos('/solicitudes?chat=solicitud:c2');
    expect(await screen.findByText('Mensaje para Ana')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir chat con Ana Ruiz' })).toHaveAttribute('aria-current', 'true');
  });

  it('en escritorio, al hacer clic en una fila cambia el panel y no cambia la ruta', async () => {
    pantalla(true);
    renderDos('/solicitudes');
    await screen.findByText('Quiero bajar de peso sin dejar el gimnasio');
    await userEvent.click(screen.getByRole('link', { name: 'Abrir chat con Ana Ruiz' }));
    expect(await screen.findByText('Mensaje para Ana')).toBeInTheDocument();
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/solicitudes?chat=solicitud:c2');
    expect(screen.queryByText('Quiero bajar de peso sin dejar el gimnasio')).not.toBeInTheDocument();
  });

  it('en celular solo muestra la lista y la fila abre la página completa', async () => {
    pantalla(false);
    renderDos('/solicitudes');
    const fila = await screen.findByRole('link', { name: 'Abrir chat con Ana Ruiz' });
    expect(screen.queryByRole('region', { name: 'Conversación seleccionada' })).not.toBeInTheDocument();
    await userEvent.click(fila);
    expect(await screen.findByText('Mensaje para Ana')).toBeInTheDocument();
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/solicitudes/c2');
  });

  it('sin matchMedia (celular) no elige en el panel y no cambia la URL', async () => {
    renderDos('/solicitudes');
    await userEvent.click(await screen.findByRole('link', { name: 'Abrir chat con Ana Ruiz' }));
    expect(await screen.findByText('Mensaje para Ana')).toBeInTheDocument();
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/solicitudes/c2');
  });

  it('sin conversaciones, el panel dice «Elige una conversación»', async () => {
    pantalla(true);
    vi.mocked(repo.listMyThreads).mockResolvedValue([]);
    renderDos('/solicitudes');
    expect(await screen.findByText('Aún no tienes conversaciones.')).toBeInTheDocument();
    expect(screen.getByText('Elige una conversación')).toBeInTheDocument();
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/solicitudes');
  });
});
