import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo } from '../../data';
import ElegirNutricionista from './ElegirNutricionista';
import VerComprobante from './VerComprobante';
import { formatMoney, formatPrecio } from './formato';

vi.mock('../../data', () => ({
  repo: {
    listAvailableNutritionists: vi.fn(),
    getReceiptUrl: vi.fn(),
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('ElegirNutricionista', () => {
  it('sin nutricionistas con cupo deja solo «Que VITGO me asigne uno» con el aviso', async () => {
    vi.mocked(repo.listAvailableNutritionists).mockResolvedValue([]);
    const onChange = vi.fn();
    render(<ElegirNutricionista value={null} onChange={onChange} />);

    expect(await screen.findByText('Por ahora no hay nutricionistas con cupo; VITGO te asignará uno.')).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(1);
    expect(screen.getByRole('radio', { name: /Que VITGO me asigne uno/ })).toBeChecked();
  });

  it('muestra la valoración, los cupos libres y elige con el id', async () => {
    const user = userEvent.setup();
    vi.mocked(repo.listAvailableNutritionists).mockResolvedValue([
      { id: 'nut-1', full_name: 'Lic. Rosa Mena', avatar_url: null, rating: { average: 4.5, count: 2 }, free_slots: 3 },
      { id: 'nut-2', full_name: 'Lic. Luis Vera', avatar_url: null, rating: { average: null, count: 0 }, free_slots: 1 },
    ]);
    const onChange = vi.fn();
    render(<ElegirNutricionista value={null} onChange={onChange} />);

    expect(await screen.findByText('2 reseñas')).toBeInTheDocument();
    expect(screen.getByText('Sin reseñas aún')).toBeInTheDocument();
    expect(screen.getByText('Cupos libres: 3')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: /Lic\. Luis Vera/ }));
    expect(onChange).toHaveBeenCalledWith('nut-2');
  });

  it('error al cargar muestra Reintentar', async () => {
    vi.mocked(repo.listAvailableNutritionists).mockRejectedValueOnce(new Error('Falla de red'));
    vi.mocked(repo.listAvailableNutritionists).mockResolvedValueOnce([]);
    render(<ElegirNutricionista value={null} onChange={vi.fn()} />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText(/Por ahora no hay nutricionistas/)).toBeInTheDocument();
  });
});

describe('VerComprobante', () => {
  it('si no se puede abrir muestra el error con Reintentar', async () => {
    vi.mocked(repo.getReceiptUrl).mockRejectedValue(new Error('caducó'));
    render(<VerComprobante path="pac-1/s1.pdf" />);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Ver comprobante' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos abrir el comprobante.');
    expect(repo.getReceiptUrl).toHaveBeenCalledWith('pac-1/s1.pdf');
  });
});

describe('formato de montos', () => {
  it('usa coma decimal y punto de miles', () => {
    expect(formatMoney(12.5)).toBe('$12,50');
    expect(formatMoney(1234)).toBe('$1.234,00');
    expect(formatPrecio(40)).toBe('$40');
    expect(formatPrecio(9.5)).toBe('$9,50');
  });
});
