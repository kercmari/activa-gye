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
    listAvailableNutritionists: vi.fn(),
    choosePatientPlan: vi.fn(),
  },
}));

const basico: SubscriptionPlan = {
  id: 'plan-bas', name: 'Plan básico', monthly_price: 25, patient_quota: 1, active: true, sort: 1,
  daily_record_limit: null, recipe_quota: 5, features: ['Una nutricionista asignada'],
};

const avanzado: SubscriptionPlan = {
  id: 'plan-avz', name: 'Plan avanzado', monthly_price: 40, patient_quota: 1, active: true, sort: 2,
  daily_record_limit: null, recipe_quota: 10, features: ['Calendario con días de tus recetas'],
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
  vi.mocked(repo.listAvailableNutritionists).mockResolvedValue([]);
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

  it('el clic en «Suscribirme» lleva al paso 2 «Elige tu nutricionista»', async () => {
    renderPlanes();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Suscribirme al Plan básico' }));

    expect(await screen.findByRole('heading', { name: 'Elige tu nutricionista' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuar al pago' })).toBeEnabled();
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
