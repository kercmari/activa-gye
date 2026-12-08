import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import AdminSuscripcionesPage from './AdminSuscripcionesPage';

/** Error con nombre AppError: errorMessage muestra su texto (el resto muestra un mensaje genérico). */
function appError(message: string): Error {
  const e = new Error(message);
  e.name = 'AppError';
  return e;
}

const h = vi.hoisted(() => ({
  repo: {
    adminSubscriptionsOverview: vi.fn(),
    markInvoicePaid: vi.fn(),
    cancelInvoice: vi.fn(),
    getReceiptUrl: vi.fn(),
  },
}));

vi.mock('../../data', () => ({ repo: h.repo }));
vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { id: 'yo', email: 'yo@activagye.test' }, profile: { role: 'admin' } },
    loading: false,
    refresh: async () => {},
  }),
}));
vi.mock('../../auth/SettingsContext', () => ({
  usePhase: (n: number) => n === 1,
  useSettings: () => ({
    settings: { phase1: true, phase2: false, phase3: false, patient_limit: 5, patients_count: 2 },
    loading: false,
    reload: async () => {},
  }),
}));

const PENDIENTE = {
  invoice_id: 'f-1',
  subscription_id: 's-1',
  audience: 'nutricionista' as const,
  user_id: 'u-1',
  full_name: 'Ana Pérez',
  email: 'ana@correo.test',
  plan_name: 'Starter',
  amount: 9,
  status: 'pendiente' as const,
  created_at: '2026-11-20T15:00:00Z',
  period_end: null,
  recipes_left: null,
  payment_reference: null,
  invoice_status: 'pendiente' as const,
};

const REPORTADA = {
  ...PENDIENTE,
  invoice_id: 'f-3',
  subscription_id: 's-3',
  audience: 'paciente' as const,
  user_id: 'u-3',
  full_name: 'Marta Vera',
  email: 'marta@correo.test',
  plan_name: 'Seguimiento mensual',
  amount: 40,
  payment_reference: 'TRF-123',
  invoice_status: 'reportada' as const,
};

const ACTIVA = {
  invoice_id: 'f-2',
  subscription_id: 's-2',
  audience: 'paciente' as const,
  user_id: 'u-2',
  full_name: 'Luis Soto',
  email: 'luis@correo.test',
  plan_name: 'Seguimiento mensual',
  amount: 40,
  status: 'activa' as const,
  created_at: '2026-11-01T15:00:00Z',
  period_end: '2026-12-15T00:00:00Z',
  recipes_left: 7,
  payment_reference: 'TRF-999',
  invoice_status: 'pagada' as const,
};

beforeEach(() => {
  vi.clearAllMocks();
  h.repo.adminSubscriptionsOverview.mockResolvedValue({ pending: [PENDIENTE], active: [ACTIVA] });
  h.repo.markInvoicePaid.mockResolvedValue(undefined);
  h.repo.cancelInvoice.mockResolvedValue(undefined);
});

function renderPage() {
  return render(
    <MemoryRouter>
      <AdminSuscripcionesPage />
    </MemoryRouter>,
  );
}

describe('AdminSuscripcionesPage', () => {
  it('muestra cargando y luego las solicitudes pendientes y las activas', async () => {
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('Cargando suscripciones');

    expect(await screen.findByRole('heading', { name: 'Solicitudes pendientes' })).toBeInTheDocument();
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.getByText('Luis Soto')).toBeInTheDocument();
    expect(screen.getByText(/Recetas restantes: 7/)).toBeInTheDocument();
  });

  it('«Escribir» abre el correo del usuario con mailto:', async () => {
    renderPage();
    const enlace = await screen.findByRole('link', { name: 'Escribir' });
    expect(enlace.getAttribute('href')).toMatch(/^mailto:ana%40correo\.test\?subject=/);
    expect(enlace.getAttribute('href')).toContain(encodeURIComponent('Tu suscripción VITGO'));
  });

  it('Aprobar pide confirmación y llama markInvoicePaid con la factura', async () => {
    const user = userEvent.setup();
    renderPage();
    const pendientes = await screen.findByRole('heading', { name: 'Solicitudes pendientes' });
    const tarjeta = pendientes.parentElement as HTMLElement;

    await user.click(within(tarjeta).getByRole('button', { name: 'Aprobar' }));
    const dialogo = screen.getByRole('dialog');
    expect(within(dialogo).getByText('¿Aprobar esta suscripción?')).toBeInTheDocument();
    expect(h.repo.markInvoicePaid).not.toHaveBeenCalled();

    await user.click(within(dialogo).getByRole('button', { name: 'Sí, aprobar' }));
    await waitFor(() => expect(h.repo.markInvoicePaid).toHaveBeenCalledWith('f-1'));
    expect(await screen.findByRole('status')).toHaveTextContent('aprobada');
  });

  it('Rechazar llama cancelInvoice tras confirmar', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Ana Pérez');

    await user.click(screen.getByRole('button', { name: 'Rechazar' }));
    await user.click(screen.getByRole('button', { name: 'Sí, rechazar' }));
    await waitFor(() => expect(h.repo.cancelInvoice).toHaveBeenCalledWith('f-1'));
    expect(h.repo.markInvoicePaid).not.toHaveBeenCalled();
  });

  it('sin solicitudes ni activas muestra los estados vacíos', async () => {
    h.repo.adminSubscriptionsOverview.mockResolvedValue({ pending: [], active: [] });
    renderPage();

    expect(await screen.findByText('No hay solicitudes pendientes')).toBeInTheDocument();
    expect(screen.getByText('No hay suscripciones activas')).toBeInTheDocument();
  });

  it('si falla la carga muestra el error y «Reintentar» vuelve a cargar', async () => {
    const user = userEvent.setup();
    // La carga falla hasta que se pulsa «Reintentar» (el contador del menú también la llama).
    h.repo.adminSubscriptionsOverview.mockRejectedValue(appError('Sin conexión'));
    renderPage();

    expect(await screen.findByText('Sin conexión')).toBeInTheDocument();
    h.repo.adminSubscriptionsOverview.mockResolvedValue({ pending: [PENDIENTE], active: [ACTIVA] });
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Ana Pérez')).toBeInTheDocument();
  });

  it('si aprobar falla, muestra el error y no cierra como éxito', async () => {
    const user = userEvent.setup();
    h.repo.markInvoicePaid.mockRejectedValueOnce(appError('Factura ya pagada'));
    renderPage();
    await screen.findByText('Ana Pérez');

    await user.click(screen.getByRole('button', { name: 'Aprobar' }));
    await user.click(screen.getByRole('button', { name: 'Sí, aprobar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Factura ya pagada');
  });
});

describe('AdminSuscripcionesPage · estado del pago', () => {
  it('una solicitud esperando pago muestra «Esperando pago» y no muestra comprobante', async () => {
    renderPage();
    const fila = (await screen.findByText('Ana Pérez')).closest('li') as HTMLElement;
    expect(within(fila).getByText('Esperando pago')).toBeInTheDocument();
    expect(within(fila).queryByText('En revisión')).not.toBeInTheDocument();
    expect(within(fila).queryByText(/Comprobante:/)).not.toBeInTheDocument();
  });

  it('una solicitud reportada muestra «En revisión» y el comprobante', async () => {
    h.repo.adminSubscriptionsOverview.mockResolvedValue({ pending: [REPORTADA], active: [] });
    renderPage();
    const fila = (await screen.findByText('Marta Vera')).closest('li') as HTMLElement;
    expect(within(fila).getByText('En revisión')).toBeInTheDocument();
    expect(within(fila).queryByText('Esperando pago')).not.toBeInTheDocument();
    expect(within(fila).getByText('TRF-123')).toBeInTheDocument();
    expect(within(fila).getByText(/Comprobante:/)).toBeInTheDocument();
  });

  it('el botón Aprobar sigue disponible en una solicitud reportada', async () => {
    h.repo.adminSubscriptionsOverview.mockResolvedValue({ pending: [REPORTADA], active: [] });
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Marta Vera');
    await user.click(screen.getByRole('button', { name: 'Aprobar' }));
    await user.click(screen.getByRole('button', { name: 'Sí, aprobar' }));
    await waitFor(() => expect(h.repo.markInvoicePaid).toHaveBeenCalledWith('f-3'));
  });
});

describe('AdminSuscripcionesPage · nutricionista elegido y comprobante', () => {
  const PACIENTE_CON_ARCHIVO = {
    ...PENDIENTE,
    invoice_id: 'f-4',
    subscription_id: 's-4',
    audience: 'paciente' as const,
    user_id: 'u-4',
    full_name: 'Rosa Mora',
    email: 'rosa@correo.test',
    plan_name: 'Básico',
    amount: 25,
    payment_reference: 'TRF-777',
    invoice_status: 'reportada' as const,
    receipt_path: 'u-4/f-4.pdf',
    nutritionist_name: 'Dra. Lucía Vera',
  };
  const PACIENTE_SIN_ARCHIVO = {
    ...PENDIENTE,
    invoice_id: 'f-5',
    subscription_id: 's-5',
    audience: 'paciente' as const,
    user_id: 'u-5',
    full_name: 'Pedro Luna',
    email: 'pedro@correo.test',
    plan_name: 'Avanzado',
    amount: 40,
    receipt_path: null,
    nutritionist_name: null,
  };

  it('muestra el nutricionista elegido y el botón «Ver comprobante» cuando hay archivo', async () => {
    h.repo.adminSubscriptionsOverview.mockResolvedValue({ pending: [PACIENTE_CON_ARCHIVO], active: [] });
    renderPage();
    const fila = (await screen.findByText('Rosa Mora')).closest('li') as HTMLElement;
    expect(within(fila).getByText('Dra. Lucía Vera')).toBeInTheDocument();
    expect(within(fila).getByText(/Nutricionista elegido:/)).toBeInTheDocument();
    expect(within(fila).getByRole('button', { name: 'Ver comprobante' })).toBeInTheDocument();
    expect(within(fila).queryByText('Sin archivo')).not.toBeInTheDocument();
  });

  it('sin nutricionista elegido muestra «VITGO asigna» y sin archivo muestra «Sin archivo»', async () => {
    h.repo.adminSubscriptionsOverview.mockResolvedValue({ pending: [PACIENTE_SIN_ARCHIVO], active: [] });
    renderPage();
    const fila = (await screen.findByText('Pedro Luna')).closest('li') as HTMLElement;
    expect(within(fila).getByText('VITGO asigna')).toBeInTheDocument();
    expect(within(fila).queryByText(/Nutricionista elegido:/)).not.toBeInTheDocument();
    expect(within(fila).getByText('Sin archivo')).toBeInTheDocument();
    expect(within(fila).queryByRole('button', { name: 'Ver comprobante' })).not.toBeInTheDocument();
  });

  it('una solicitud de nutricionista no muestra la línea de nutricionista elegido', async () => {
    renderPage();
    const fila = (await screen.findByText('Ana Pérez')).closest('li') as HTMLElement;
    expect(within(fila).queryByText(/Nutricionista elegido:/)).not.toBeInTheDocument();
    expect(within(fila).queryByText('VITGO asigna')).not.toBeInTheDocument();
  });

  it('«Ver comprobante» pide la URL con la ruta exacta y la abre en pestaña nueva', async () => {
    const user = userEvent.setup();
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    h.repo.getReceiptUrl.mockResolvedValue('https://storage.test/firmada');
    h.repo.adminSubscriptionsOverview.mockResolvedValue({ pending: [PACIENTE_CON_ARCHIVO], active: [] });
    renderPage();
    const fila = (await screen.findByText('Rosa Mora')).closest('li') as HTMLElement;

    await user.click(within(fila).getByRole('button', { name: 'Ver comprobante' }));
    await waitFor(() => expect(open).toHaveBeenCalledWith('https://storage.test/firmada', '_blank', 'noopener,noreferrer'));
    expect(h.repo.getReceiptUrl).toHaveBeenCalledWith('u-4/f-4.pdf');
    open.mockRestore();
  });

  it('si falla pedir el comprobante muestra el error', async () => {
    const user = userEvent.setup();
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    h.repo.getReceiptUrl.mockRejectedValue(appError('No se pudo abrir el comprobante'));
    h.repo.adminSubscriptionsOverview.mockResolvedValue({ pending: [PACIENTE_CON_ARCHIVO], active: [] });
    renderPage();
    const fila = (await screen.findByText('Rosa Mora')).closest('li') as HTMLElement;

    await user.click(within(fila).getByRole('button', { name: 'Ver comprobante' }));
    expect(await within(fila).findByRole('alert')).toHaveTextContent('No se pudo abrir el comprobante');
    expect(open).not.toHaveBeenCalled();
    open.mockRestore();
  });
});

describe('AdminSuscripcionesPage · filtros', () => {
  it('el filtro de estado muestra solo pendientes o solo activas, y el buscador filtra por nombre', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Ana Pérez');
    await user.selectOptions(screen.getByLabelText('Estado'), 'activas');
    expect(screen.queryByRole('heading', { name: 'Solicitudes pendientes' })).not.toBeInTheDocument();
    expect(screen.getByText('Luis Soto')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Estado'), 'pendientes');
    expect(screen.queryByRole('heading', { name: 'Suscripciones activas' })).not.toBeInTheDocument();
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Estado'), 'todas');
    await user.type(screen.getByLabelText('Buscar por nombre, correo o plan'), 'luis');
    expect(screen.queryByText('Ana Pérez')).not.toBeInTheDocument();
    expect(screen.getByText('Luis Soto')).toBeInTheDocument();
    expect(screen.getByText('Ninguna solicitud coincide')).toBeInTheDocument();
  });
});

describe('AdminSuscripcionesPage · listas sin desborde a 360 px', () => {
  it('las listas de pendientes y activas son una columna y sus tarjetas pueden encogerse (RW1 BLOCKING 1)', async () => {
    renderPage();
    const pendiente = await screen.findByText('Ana Pérez');
    const activa = await screen.findByText('Luis Soto');
    const listaPendientes = pendiente.closest('li')!.parentElement!;
    const listaActivas = activa.closest('li')!.parentElement!;
    for (const lista of [listaPendientes, listaActivas]) {
      expect(lista).toHaveClass('grid', 'grid-cols-1');
      for (const li of Array.from(lista.children)) expect(li).toHaveClass('min-w-0');
    }
  });
});
