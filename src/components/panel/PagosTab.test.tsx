import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { repo } from '../../data';
import type { Invoice, PatientSubscription, RecipeBalance, Session, SubscriptionPlan } from '../../data/types';
import { useAuth } from '../../auth/AuthContext';
import { usePhase } from '../../auth/SettingsContext';
import PagosTab from './PagosTab';

vi.mock('../../auth/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../../auth/SettingsContext', () => ({ usePhase: vi.fn(() => false) }));
vi.mock('../../data', () => ({
  repo: {
    listMyInvoices: vi.fn(),
    reportInvoicePaid: vi.fn(),
    getMyPatientSubscription: vi.fn(),
    getRecipeBalance: vi.fn(),
    listPatientPlans: vi.fn(),
    listAvailableNutritionists: vi.fn(),
    choosePatientPlan: vi.fn(),
    uploadReceipt: vi.fn(),
    reportSubscriptionReceipt: vi.fn(),
    getReceiptUrl: vi.fn(),
  },
}));

const SESSION: Session = {
  user: { id: 'u1', email: 'ana@activagye.test' },
  profile: {
    id: 'u1', full_name: 'Ana Pérez', birth_date: '2000-05-10', sex: 'femenino', phone: null, sector_id: null,
    goal: null, activity_level: null, role: 'usuario', created_at: '2026-01-01', updated_at: '2026-01-01',
  },
};

const PLAN: SubscriptionPlan = {
  id: 'plan-avz', name: 'Plan avanzado', audience: 'paciente', monthly_price: 40, patient_quota: 1,
  daily_record_limit: null, recipe_quota: 10, features: [], active: true, sort: 2,
} as unknown as SubscriptionPlan;

function invoice(id: string, amount: number, status: Invoice['status'], overrides: Partial<Invoice> = {}): Invoice {
  return {
    id, payer_id: 'u1', payee_id: 'n1', kind: 'consulta', subscription_id: null,
    concept: `Consulta ${id}`, amount, status, payment_reference: null, receipt_path: null, reported_at: null, paid_at: null,
    created_at: '2026-11-10T15:00:00Z', payee_name: 'Lic. Rosa Mena', ...overrides,
  };
}

function suscripcion(status: Invoice['status'], overrides: Partial<Invoice> = {}): Invoice {
  return invoice('s1', 40, status, {
    kind: 'suscripcion_paciente', concept: 'Suscripción mensual', payee_name: 'Administración', ...overrides,
  });
}

function renderTab() {
  return render(
    <MemoryRouter>
      <PagosTab />
    </MemoryRouter>,
  );
}

function archivo(tipo: string, size = 1024): File {
  const file = new File(['x'], 'comprobante', { type: tipo });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

beforeEach(() => {
  vi.mocked(useAuth).mockReturnValue({ session: SESSION, loading: false, refresh: vi.fn(async () => {}) });
  vi.mocked(usePhase).mockReturnValue(false);
  vi.mocked(repo.reportInvoicePaid).mockReset();
  vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(null);
  vi.mocked(repo.listPatientPlans).mockResolvedValue([PLAN]);
  vi.mocked(repo.listAvailableNutritionists).mockResolvedValue([]);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('PagosTab (cobros)', () => {
  it('suma lo pendiente', async () => {
    vi.mocked(repo.listMyInvoices).mockResolvedValue([
      invoice('i1', 12.5, 'pendiente'),
      invoice('i2', 7.25, 'pendiente'),
      invoice('i3', 30, 'reportada', { payment_reference: 'REF-1' }),
      invoice('i4', 100, 'pagada'),
      invoice('i5', 999, 'pendiente', { payer_id: 'otro' }),
    ]);
    renderTab();

    expect(await screen.findByText('Pendiente por pagar: $19,75')).toBeInTheDocument();
    expect(screen.getByText('En revisión')).toBeInTheDocument();
    expect(screen.getByText('Pagada')).toBeInTheDocument();
    expect(screen.getAllByText('Pendiente')).toHaveLength(2);
  });

  it('no suma la factura de suscripción de paciente (se paga a la administración)', async () => {
    vi.mocked(repo.listMyInvoices).mockResolvedValue([
      invoice('i1', 12.25, 'pendiente'),
      suscripcion('pendiente'),
    ]);
    renderTab();

    expect(await screen.findByText('Pendiente por pagar: $12,25')).toBeInTheDocument();
  });

  it('informar pago valida y llama reportInvoicePaid', async () => {
    const user = userEvent.setup();
    vi.mocked(repo.listMyInvoices).mockResolvedValue([invoice('i1', 12.5, 'pendiente')]);
    vi.mocked(repo.reportInvoicePaid).mockResolvedValue(undefined);
    renderTab();

    const input = await screen.findByLabelText('Número de comprobante');
    await user.type(input, 'abc');
    await user.click(screen.getByRole('button', { name: 'Informar pago' }));
    expect(await screen.findByText('El número de comprobante debe tener entre 4 y 100 caracteres.')).toBeInTheDocument();
    expect(repo.reportInvoicePaid).not.toHaveBeenCalled();

    await user.clear(input);
    await user.type(input, '  REF-12345  ');
    await user.click(screen.getByRole('button', { name: 'Informar pago' }));

    await waitFor(() => expect(repo.reportInvoicePaid).toHaveBeenCalledWith('i1', 'REF-12345'));
    expect(await screen.findByText('En revisión')).toBeInTheDocument();
    expect(screen.getByText('REF-12345')).toBeInTheDocument();
  });

  it('vacío muestra No tienes cobros (fase 2 apagada)', async () => {
    vi.mocked(repo.listMyInvoices).mockResolvedValue([]);
    renderTab();

    expect(await screen.findByText('No tienes cobros.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver mi nutricionista' })).toBeInTheDocument();
  });

  it('con la fase 2 apagada no muestra planes ni datos de transferencia', async () => {
    vi.mocked(repo.listMyInvoices).mockResolvedValue([suscripcion('pendiente')]);
    renderTab();

    expect(await screen.findByText('Suscripción mensual')).toBeInTheDocument();
    expect(screen.queryByText('Elige tu plan')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Datos para transferencia' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Foto o PDF del comprobante')).not.toBeInTheDocument();
    expect(repo.getMyPatientSubscription).not.toHaveBeenCalled();
  });
});

describe('PagosTab (plan y suscripción, fase 2)', () => {
  beforeEach(() => {
    vi.mocked(usePhase).mockReturnValue(true);
  });

  it('sin plan muestra el paso 1 «Elige tu plan» además de la línea «No tienes cobros»', async () => {
    vi.mocked(repo.listMyInvoices).mockResolvedValue([]);
    renderTab();

    expect(await screen.findByRole('heading', { name: 'Elige tu plan' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a mi semana' })).toHaveAttribute('href', '/mi-plan/hoy');
    // El paso 1 va acompañado de la línea «No tienes cobros.», pero no es lo único de la pestaña.
    expect(screen.getByText('No tienes cobros.')).toBeInTheDocument();
  });

  it('pendiente sin comprobante muestra los datos de transferencia y el formulario de comprobante', async () => {
    vi.mocked(repo.listMyInvoices).mockResolvedValue([suscripcion('pendiente')]);
    renderTab();

    expect(await screen.findByText(/Pendiente de aprobación de la administración/)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Datos para transferencia' })).toHaveTextContent('Banco Guayaquil');
    expect(screen.getByLabelText('Foto o PDF del comprobante')).toBeInTheDocument();
    expect(screen.getByLabelText('Número de comprobante')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar comprobante' })).toBeInTheDocument();
    expect(screen.queryByText('Elige tu plan')).not.toBeInTheDocument();
  });

  it('en revisión muestra el estado, el número y «Ver comprobante»', async () => {
    vi.mocked(repo.listMyInvoices).mockResolvedValue([
      suscripcion('reportada', { payment_reference: 'TRX-2026-0001', receipt_path: 'pac-1/s1.pdf' }),
    ]);
    renderTab();

    expect(await screen.findByText(/Comprobante enviado/)).toBeInTheDocument();
    // El número aparece en el bloque de estado y en la fila del cobro.
    expect(screen.getAllByText('TRX-2026-0001').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: 'Ver comprobante' }).length).toBeGreaterThan(0);
  });

  it('activa muestra el plan, el nutricionista, el saldo y «Cambiar o renovar plan»', async () => {
    const sub = {
      id: 'sub-1', plan_name: 'Plan básico', status: 'activa', current_period_end: '2099-01-15T00:00:00Z',
      nutritionist_id: 'n1', nutritionist_name: 'Lic. Rosa Mena',
    } as unknown as PatientSubscription;
    const saldo: RecipeBalance = { left: 3, quota: 5, period_end: '2099-01-15T00:00:00Z' };
    vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(sub);
    vi.mocked(repo.getRecipeBalance).mockResolvedValue(saldo);
    vi.mocked(repo.listMyInvoices).mockResolvedValue([]);
    renderTab();

    expect(await screen.findByText('Plan básico')).toBeInTheDocument();
    expect(screen.getByText('Nutricionista: Lic. Rosa Mena')).toBeInTheDocument();
    expect(screen.getByText(/Te quedan 3 de 5 recetas/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cambiar o renovar plan' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Elige tu plan' })).not.toBeInTheDocument();
  });

  it('activa sin nutricionista asignada muestra «Nutricionista: por asignar»', async () => {
    const sub = {
      id: 'sub-2', plan_name: 'Plan básico', status: 'activa', current_period_end: '2099-01-15T00:00:00Z',
      nutritionist_id: null, nutritionist_name: null,
    } as unknown as PatientSubscription;
    vi.mocked(repo.getMyPatientSubscription).mockResolvedValue(sub);
    vi.mocked(repo.getRecipeBalance).mockResolvedValue({ left: 5, quota: 5, period_end: '2099-01-15T00:00:00Z' });
    vi.mocked(repo.listMyInvoices).mockResolvedValue([]);
    renderTab();

    expect(await screen.findByText('Nutricionista: por asignar')).toBeInTheDocument();
    expect(screen.queryByText(/Nutricionista: null/)).not.toBeInTheDocument();
  });

  it('plan → nutricionista → continuar llama choosePatientPlan con el id del plan y del nutricionista', async () => {
    vi.mocked(repo.listMyInvoices).mockResolvedValue([]);
    vi.mocked(repo.listAvailableNutritionists).mockResolvedValue([
      { id: 'nut-1', full_name: 'Lic. Rosa Mena', avatar_url: null, rating: { average: null, count: 0 }, free_slots: 2 },
    ]);
    vi.mocked(repo.choosePatientPlan).mockResolvedValue(suscripcion('pendiente', { amount: 40 }));
    renderTab();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Suscribirme al Plan avanzado' }));
    await user.click(await screen.findByRole('radio', { name: /Lic\. Rosa Mena/ }));
    await user.click(screen.getByRole('button', { name: 'Continuar al pago' }));

    await waitFor(() => expect(repo.choosePatientPlan).toHaveBeenCalledWith('plan-avz', 'nut-1'));
  });

  it('«Que VITGO me asigne uno» llama choosePatientPlan con null', async () => {
    vi.mocked(repo.listMyInvoices).mockResolvedValue([]);
    vi.mocked(repo.choosePatientPlan).mockResolvedValue(suscripcion('pendiente', { amount: 40 }));
    renderTab();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Suscribirme al Plan avanzado' }));
    await user.click(await screen.findByRole('radio', { name: /Que VITGO me asigne uno/ }));
    await user.click(screen.getByRole('button', { name: 'Continuar al pago' }));

    await waitFor(() => expect(repo.choosePatientPlan).toHaveBeenCalledWith('plan-avz', null));
  });

  it('archivo grande o de tipo malo muestra error y no sube nada', async () => {
    // applyAccept: false para que el archivo de tipo malo llegue a la validación de la app.
    const user = userEvent.setup({ applyAccept: false });
    vi.mocked(repo.listMyInvoices).mockResolvedValue([suscripcion('pendiente')]);
    renderTab();
    const input = await screen.findByLabelText('Foto o PDF del comprobante');

    await user.upload(input, archivo('text/plain'));
    await user.type(screen.getByLabelText('Número de comprobante'), 'TRX-0001');
    await user.click(screen.getByRole('button', { name: 'Enviar comprobante' }));
    expect(await screen.findByText('El comprobante debe ser una foto JPG, PNG o WEBP, o un PDF.')).toBeInTheDocument();

    await user.upload(input, archivo('image/png', 5 * 1024 * 1024 + 1));
    await user.click(screen.getByRole('button', { name: 'Enviar comprobante' }));
    expect(await screen.findByText('El comprobante no puede pesar más de 5 MB.')).toBeInTheDocument();

    expect(repo.uploadReceipt).not.toHaveBeenCalled();
    expect(repo.reportSubscriptionReceipt).not.toHaveBeenCalled();
  });

  it('envío correcto sube el archivo y luego informa el número con la ruta devuelta', async () => {
    const user = userEvent.setup();
    vi.mocked(repo.listMyInvoices).mockResolvedValue([suscripcion('pendiente')]);
    vi.mocked(repo.uploadReceipt).mockResolvedValue('pac-1/s1.pdf');
    vi.mocked(repo.reportSubscriptionReceipt).mockResolvedValue(undefined);
    renderTab();
    const input = await screen.findByLabelText('Foto o PDF del comprobante');

    await user.upload(input, archivo('application/pdf'));
    await user.type(screen.getByLabelText('Número de comprobante'), '  TRX-2026-0001 ');
    await user.click(screen.getByRole('button', { name: 'Enviar comprobante' }));

    await waitFor(() => expect(repo.uploadReceipt).toHaveBeenCalledWith('s1', expect.any(File)));
    expect(repo.reportSubscriptionReceipt).toHaveBeenCalledWith('s1', 'TRX-2026-0001', 'pac-1/s1.pdf');
    expect(await screen.findByText(/Comprobante enviado/)).toBeInTheDocument();
  });
});
