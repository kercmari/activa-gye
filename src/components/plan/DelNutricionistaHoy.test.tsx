import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo, type Followup, type PlanDay } from '../../data';
import { DelNutricionistaHoy } from './DelNutricionistaHoy';
import { todayGuayaquil } from './fechasPlan';

vi.mock('../../data', () => ({
  repo: {
    listPlanDays: vi.fn(),
    listFollowups: vi.fn(),
  },
}));

vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({ session: { user: { id: 'pac-1', email: 'ana@ejemplo.ec' }, profile: {} }, loading: false, refresh: async () => {} }),
}));

vi.mock('../../auth/SettingsContext', () => ({
  usePhase: () => true,
}));

const mock = vi.mocked(repo);
const hoy = todayGuayaquil();

function planDeHoy(over: Partial<PlanDay> = {}): PlanDay {
  return {
    id: 'pd1',
    patient_id: 'pac-1',
    nutritionist_id: 'nut-1',
    day: hoy,
    title: 'Día con pollo',
    meals: 'Almuerzo: pollo con ensalada',
    exercise: null,
    notes: null,
    done_at: null,
    patient_note: null,
    prescription_id: 'rx-1',
    created_at: hoy,
    updated_at: hoy,
    ...over,
  } as PlanDay;
}

function seguimiento(over: Partial<Followup> = {}): Followup {
  return {
    id: 'f1',
    patient_id: 'pac-1',
    nutritionist_id: 'nut-1',
    followup_date: hoy,
    weight_kg: 72.5,
    waist_cm: 84,
    observations: 'Buen progreso esta semana',
    recommendations: 'Subir las caminatas',
    created_at: hoy,
    ...over,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  mock.listPlanDays.mockResolvedValue([]);
  mock.listFollowups.mockResolvedValue([]);
});

describe('DelNutricionistaHoy', () => {
  it('sin receta ni seguimiento de hoy no muestra nada', async () => {
    mock.listPlanDays.mockResolvedValue([]);
    mock.listFollowups.mockResolvedValue([seguimiento({ followup_date: '2000-01-01' })]);
    const { container } = render(<DelNutricionistaHoy />);
    await waitFor(() => expect(mock.listFollowups).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText('De tu nutricionista')).not.toBeInTheDocument();
  });

  it('con la receta de hoy: muestra el resumen cerrado y al abrir muestra la tarjeta del día', async () => {
    mock.listPlanDays.mockResolvedValue([planDeHoy()]);
    render(<DelNutricionistaHoy />);
    const resumen = await screen.findByText('De tu nutricionista');
    const desplegable = resumen.closest('details');
    expect(desplegable).not.toHaveAttribute('open');
    expect(screen.queryByText('Almuerzo: pollo con ensalada')).not.toBeVisible();

    await userEvent.click(resumen);
    expect(desplegable).toHaveAttribute('open');
    expect(screen.getByText('Día con pollo')).toBeVisible();
    expect(screen.getByText('Almuerzo: pollo con ensalada')).toBeVisible();
    expect(screen.queryByText('· Seguimiento')).not.toBeInTheDocument();
  });

  it('muestra el seguimiento de hoy, pero no el de otro día', async () => {
    mock.listPlanDays.mockResolvedValue([planDeHoy()]);
    mock.listFollowups.mockResolvedValue([
      seguimiento({ followup_date: '2000-01-01', observations: 'Texto de otro día', weight_kg: 99 }),
      seguimiento(),
    ]);
    render(<DelNutricionistaHoy />);
    expect(await screen.findByText('De tu nutricionista')).toBeInTheDocument();
    expect(screen.getByText('· Seguimiento')).toBeInTheDocument();
    expect(screen.getByText('Peso: 72.5 kg · Cintura: 84 cm')).toBeInTheDocument();
    expect(screen.getByText('Buen progreso esta semana')).toBeInTheDocument();
    expect(screen.getByText('Subir las caminatas')).toBeInTheDocument();
    expect(screen.queryByText('Texto de otro día')).not.toBeInTheDocument();
    expect(mock.listPlanDays).toHaveBeenCalledWith('pac-1', hoy, hoy);
  });

  it('solo seguimiento de hoy (sin receta): muestra el desplegable con el seguimiento', async () => {
    mock.listFollowups.mockResolvedValue([seguimiento({ weight_kg: null, waist_cm: null, recommendations: '' })]);
    render(<DelNutricionistaHoy />);
    expect(await screen.findByText('· Seguimiento')).toBeInTheDocument();
    expect(screen.getByText('Buen progreso esta semana')).toBeInTheDocument();
    expect(screen.queryByText(/Peso:/)).not.toBeInTheDocument();
    expect(screen.queryByText('Recomendaciones')).not.toBeInTheDocument();
  });

  it('si la carga falla no muestra nada', async () => {
    mock.listPlanDays.mockRejectedValue(new Error('sin red'));
    const { container } = render(<DelNutricionistaHoy />);
    await waitFor(() => expect(mock.listPlanDays).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});
