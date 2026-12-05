import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import AdminAprobacionesPage from './AdminAprobacionesPage';

/** Error con nombre AppError: errorMessage muestra su texto. */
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
    adminPendingNutritionists: vi.fn(),
    adminReviewNutri: vi.fn(),
  },
}));

vi.mock('../../data', () => ({ repo: h.repo }));
vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { id: 'yo', email: 'yo@activagye.test' }, profile: { role: 'admin', manages_phases: false } },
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

const SUSCRIPCION = {
  invoice_id: 'f-1',
  subscription_id: 's-1',
  audience: 'paciente' as const,
  user_id: 'u-1',
  full_name: 'Ana Pérez',
  email: 'ana@correo.test',
  plan_name: 'Seguimiento mensual',
  amount: 40,
  status: 'pendiente' as const,
  created_at: '2026-11-20T15:00:00Z',
  period_end: null,
  recipes_left: null,
  payment_reference: null,
  invoice_status: 'pendiente' as const,
  nutritionist_name: null,
  receipt_path: null,
};

const SEGUNDA_SUSCRIPCION = {
  ...SUSCRIPCION,
  invoice_id: 'f-2',
  subscription_id: 's-2',
  full_name: 'Marta Vera',
  email: 'marta@correo.test',
};

const NUTRI = {
  id: 'n-1',
  full_name: 'Diego Ruiz',
  email: 'diego@correo.test',
  created_at: '2026-11-25T10:00:00Z',
};

const SEGUNDO_NUTRI = {
  id: 'n-2',
  full_name: 'Lucía Mora',
  email: 'lucia@correo.test',
  created_at: '2026-11-26T10:00:00Z',
};

beforeEach(() => {
  vi.clearAllMocks();
  h.repo.adminSubscriptionsOverview.mockResolvedValue({ pending: [SUSCRIPCION], active: [] });
  h.repo.adminPendingNutritionists.mockResolvedValue([NUTRI]);
  h.repo.markInvoicePaid.mockResolvedValue(undefined);
  h.repo.cancelInvoice.mockResolvedValue(undefined);
  h.repo.adminReviewNutri.mockResolvedValue(undefined);
});

function renderPage() {
  return render(
    <MemoryRouter>
      <AdminAprobacionesPage />
    </MemoryRouter>,
  );
}

describe('AdminAprobacionesPage', () => {
  it('muestra las dos secciones con sus filas pendientes', async () => {
    renderPage();

    const subs = await screen.findByRole('region', { name: 'Suscripciones por aprobar' });
    expect(within(subs).getByText('Ana Pérez')).toBeInTheDocument();
    expect(within(subs).getByText('Esperando pago')).toBeInTheDocument();

    const nutris = screen.getByRole('region', { name: 'Profesionales por aprobar' });
    expect(within(nutris).getByText('Diego Ruiz')).toBeInTheDocument();
    expect(within(nutris).getByText('diego@correo.test')).toBeInTheDocument();
  });

  it('Aprobar una suscripción pide confirmación y llama markInvoicePaid con la factura', async () => {
    const user = userEvent.setup();
    renderPage();

    const subs = await screen.findByRole('region', { name: 'Suscripciones por aprobar' });
    await user.click(within(subs).getByRole('button', { name: 'Aprobar' }));
    const dialogo = screen.getByRole('dialog');
    await user.click(within(dialogo).getByRole('button', { name: 'Sí, aprobar' }));

    await waitFor(() => expect(h.repo.markInvoicePaid).toHaveBeenCalledWith('f-1'));
    expect(await screen.findByRole('status')).toHaveTextContent('Suscripción de Ana Pérez aprobada. Quedó activa por 30 días.');
  });

  it('Rechazar una suscripción llama cancelInvoice tras confirmar', async () => {
    const user = userEvent.setup();
    renderPage();

    const subs = await screen.findByRole('region', { name: 'Suscripciones por aprobar' });
    await user.click(within(subs).getByRole('button', { name: 'Rechazar' }));
    await user.click(screen.getByRole('button', { name: 'Sí, rechazar' }));

    await waitFor(() => expect(h.repo.cancelInvoice).toHaveBeenCalledWith('f-1'));
    expect(h.repo.markInvoicePaid).not.toHaveBeenCalled();
  });

  it('Aprobar un nutricionista pide confirmación y llama adminReviewNutri con approve = true', async () => {
    const user = userEvent.setup();
    renderPage();

    const nutris = await screen.findByRole('region', { name: 'Profesionales por aprobar' });
    await user.click(within(nutris).getByRole('button', { name: 'Aprobar' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sí, aprobar' }));

    await waitFor(() => expect(h.repo.adminReviewNutri).toHaveBeenCalledWith('n-1', true));
    expect(await screen.findByRole('status')).toHaveTextContent('diego@correo.test ya es nutricionista.');
  });

  it('Rechazar un nutricionista llama adminReviewNutri con approve = false', async () => {
    const user = userEvent.setup();
    renderPage();

    const nutris = await screen.findByRole('region', { name: 'Profesionales por aprobar' });
    await user.click(within(nutris).getByRole('button', { name: 'Rechazar' }));
    await user.click(screen.getByRole('button', { name: 'Sí, rechazar' }));

    await waitFor(() => expect(h.repo.adminReviewNutri).toHaveBeenCalledWith('n-1', false));
    expect(await screen.findByRole('status')).toHaveTextContent('Solicitud de diego@correo.test rechazada. Sigue como paciente.');
  });

  it('sin nada por aprobar muestra el vacío en las dos secciones', async () => {
    h.repo.adminSubscriptionsOverview.mockResolvedValue({ pending: [], active: [] });
    h.repo.adminPendingNutritionists.mockResolvedValue([]);
    renderPage();

    const subs = await screen.findByRole('region', { name: 'Suscripciones por aprobar' });
    expect(within(subs).getByText('No hay nada por aprobar')).toBeInTheDocument();
    const nutris = screen.getByRole('region', { name: 'Profesionales por aprobar' });
    expect(within(nutris).getByText('No hay nada por aprobar')).toBeInTheDocument();
  });

  it('si falla la carga de nutricionistas muestra el error y Reintentar vuelve a cargar', async () => {
    const user = userEvent.setup();
    h.repo.adminPendingNutritionists.mockRejectedValueOnce(appError('No pudimos cargar a los nutricionistas.'));
    renderPage();

    const nutris = await screen.findByRole('region', { name: 'Profesionales por aprobar' });
    expect(await within(nutris).findByText('No pudimos cargar a los nutricionistas.')).toBeInTheDocument();

    const antes = h.repo.adminPendingNutritionists.mock.calls.length;
    await user.click(within(nutris).getByRole('button', { name: 'Reintentar' }));
    expect(await within(nutris).findByText('Diego Ruiz')).toBeInTheDocument();
    expect(h.repo.adminPendingNutritionists.mock.calls.length).toBeGreaterThan(antes);
  });

  it('si falla la carga de suscripciones muestra el error con Reintentar', async () => {
    h.repo.adminSubscriptionsOverview.mockRejectedValueOnce(appError('Sin conexión.'));
    renderPage();

    const subs = await screen.findByRole('region', { name: 'Suscripciones por aprobar' });
    expect(await within(subs).findByText('Sin conexión.')).toBeInTheDocument();
    expect(within(subs).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  it('si aprobar un nutricionista falla, muestra el error y no muestra éxito', async () => {
    const user = userEvent.setup();
    h.repo.adminReviewNutri.mockRejectedValueOnce(appError('No se pudo guardar la revisión.'));
    renderPage();

    const nutris = await screen.findByRole('region', { name: 'Profesionales por aprobar' });
    await user.click(within(nutris).getByRole('button', { name: 'Aprobar' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sí, aprobar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo guardar la revisión.');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('muestra cada nutricionista pendiente en la lista', async () => {
    h.repo.adminPendingNutritionists.mockResolvedValue([NUTRI, SEGUNDO_NUTRI]);
    renderPage();

    const nutris = await screen.findByRole('region', { name: 'Profesionales por aprobar' });
    expect(within(nutris).getByText('Lucía Mora')).toBeInTheDocument();
    expect(within(nutris).getAllByRole('button', { name: 'Aprobar' })).toHaveLength(2);
  });

  it('muestra varias suscripciones pendientes en su propia sección', async () => {
    h.repo.adminSubscriptionsOverview.mockResolvedValue({ pending: [SUSCRIPCION, SEGUNDA_SUSCRIPCION], active: [] });
    renderPage();

    const subs = await screen.findByRole('region', { name: 'Suscripciones por aprobar' });
    expect(within(subs).getByText('Marta Vera')).toBeInTheDocument();
    expect(within(subs).getAllByRole('button', { name: 'Aprobar' })).toHaveLength(2);
  });

  it('muestra el rol pedido y la especialidad de cada profesional', async () => {
    h.repo.adminPendingNutritionists.mockResolvedValue([
      { ...NUTRI, requested_role: 'nutricionista', specialty: null },
      { id: 'p-1', full_name: 'Paz Solís', email: 'paz@correo.test', created_at: '2026-11-27T10:00:00Z', requested_role: 'psicologo', specialty: 'Psicología infantil' },
    ]);
    renderPage();

    const profs = await screen.findByRole('region', { name: 'Profesionales por aprobar' });
    expect(within(profs).getByText('Nutricionista')).toBeInTheDocument();
    expect(within(profs).getByText('Psicólogo · Psicología infantil')).toBeInTheDocument();
  });

  it('aprobar un psicólogo pide confirmación con su rol y avisa «ya es psicólogo»', async () => {
    h.repo.adminPendingNutritionists.mockResolvedValue([
      { id: 'p-1', full_name: 'Paz Solís', email: 'paz@correo.test', created_at: '2026-11-27T10:00:00Z', requested_role: 'psicologo', specialty: 'Psicología infantil' },
    ]);
    h.repo.adminReviewNutri.mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderPage();

    const profs = await screen.findByRole('region', { name: 'Profesionales por aprobar' });
    await user.click(within(profs).getByRole('button', { name: 'Aprobar' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('¿Aprobar como psicólogo?')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Sí, aprobar' }));

    expect(h.repo.adminReviewNutri).toHaveBeenCalledWith('p-1', true);
    expect(await screen.findByRole('status')).toHaveTextContent('paz@correo.test ya es psicólogo.');
  });
});
