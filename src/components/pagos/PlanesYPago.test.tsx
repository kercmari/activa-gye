import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo } from '../../data';
import type { SubscriptionPlan } from '../../data/types';
import { usePhase } from '../../auth/SettingsContext';
import PlanesYPago from './PlanesYPago';

vi.mock('../../auth/SettingsContext', () => ({ usePhase: vi.fn(() => false) }));

vi.mock('../../data', () => ({
  repo: {
    listPatientPlans: vi.fn(),
    choosePatientPlan: vi.fn(),
  },
}));

const basico: SubscriptionPlan = {
  id: 'plan-bas', name: 'Plan básico', monthly_price: 25, patient_quota: 1, active: true, sort: 1,
  daily_record_limit: null, recipe_quota: null, consult_quota: 2, features: ['Chat con tus profesionales', 'Calendario armado por tu nutricionista'],
};

const avanzado: SubscriptionPlan = {
  id: 'plan-avz', name: 'Plan avanzado', monthly_price: 40, patient_quota: 1, active: true, sort: 2,
  daily_record_limit: null, recipe_quota: null, consult_quota: 4, features: ['Seguimiento semanal'],
};

function renderPlanes() {
  return render(
    <MemoryRouter>
      <PlanesYPago />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(usePhase).mockReturnValue(false);
  vi.mocked(repo.listPatientPlans).mockResolvedValue([basico, avanzado]);
});

describe('tarjetas de planes', () => {
  it('cada plan tiene su botón «Suscribirme» con nombre accesible del plan', async () => {
    renderPlanes();

    expect(await screen.findByRole('button', { name: 'Suscribirme al Plan básico' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Suscribirme al Plan avanzado' })).toBeInTheDocument();
    expect(screen.getAllByText('Suscribirme')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Elegir este plan' })).toBeNull();
  });

  it('«Recomendado» aparece solo en el plan de mayor precio', async () => {
    renderPlanes();
    await screen.findByRole('button', { name: 'Suscribirme al Plan avanzado' });

    const etiquetas = screen.getAllByText('Recomendado');
    expect(etiquetas).toHaveLength(1);
    const tarjeta = etiquetas[0].closest('li');
    expect(tarjeta).not.toBeNull();
    expect(within(tarjeta as HTMLElement).getByText('Plan avanzado')).toBeInTheDocument();
    expect(within(tarjeta as HTMLElement).queryByText('Plan básico')).toBeNull();
  });

  it('«Suscribirme» registra el plan sin nutricionista y lleva al paso 2 «Paga y envía tu comprobante»', async () => {
    vi.mocked(repo.choosePatientPlan).mockResolvedValue({ id: 'inv-1', amount: 25, concept: 'Plan básico' } as never);
    renderPlanes();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Suscribirme al Plan básico' }));

    expect(repo.choosePatientPlan).toHaveBeenCalledWith('plan-bas', null);
    expect(await screen.findByRole('heading', { name: 'Paga y envía tu comprobante' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Elige tu nutricionista' })).toBeNull();
    expect(screen.getByRole('list', { name: 'Pasos para suscribirte' })).toHaveTextContent('Elige tu plan');
  });

  it('si registrar el plan falla muestra el error y se queda en el paso 1', async () => {
    vi.mocked(repo.choosePatientPlan).mockRejectedValue(new Error('Falla de red'));
    renderPlanes();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Suscribirme al Plan básico' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal. Inténtalo de nuevo.');
    expect(screen.getByRole('heading', { name: 'Elige tu plan' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Suscribirme al Plan básico' })).toBeEnabled();
  });

  it('cada plan muestra sus consultas y sus beneficios con check', async () => {
    renderPlanes();
    expect(await screen.findByText('2 consultas al mes')).toBeInTheDocument();
    expect(screen.getByText('4 consultas al mes')).toBeInTheDocument();
    expect(screen.getByText('Chat con tus profesionales')).toBeInTheDocument();
    expect(screen.getByText('Seguimiento semanal')).toBeInTheDocument();
    expect(screen.queryByText(/recetas/)).toBeNull();
  });

  it('con la fase 3 encendida, cada plan pagado dice «Psicólogos: elige y agenda citas»', async () => {
    vi.mocked(usePhase).mockImplementation((n) => n === 3);
    renderPlanes();
    expect(await screen.findAllByText('Psicólogos: elige y agenda citas')).toHaveLength(2);
  });

  it('con la fase 3 apagada no aparece la línea de psicólogos', async () => {
    renderPlanes();
    await screen.findByRole('button', { name: 'Suscribirme al Plan básico' });
    expect(screen.queryByText('Psicólogos: elige y agenda citas')).not.toBeInTheDocument();
  });
});
