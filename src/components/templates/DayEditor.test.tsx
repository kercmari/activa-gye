import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PlanTemplateItem } from '../../data';
import DayEditor from './DayEditor';

vi.mock('../../data', () => ({
  repo: {
    adminSaveTemplateItem: vi.fn(),
    adminDeleteTemplateItem: vi.fn(),
  },
}));

const DETALLE = [
  'Porción: 1 plato de lentejas.',
  '',
  'Ingredientes:',
  '- 1 taza de lentejas',
  '- Zanahoria',
  '',
  'Tip de preparación saludable: cocina las lentejas sin sal al inicio.',
].join('\n');

const items: PlanTemplateItem[] = [
  { id: 'p1', template_id: 't1', day_number: 1, at_time: '13:00', kind: 'comida', title: 'Almuerzo: lentejas', detail: DETALLE, sort: 0 },
];

describe('DayEditor (lista del día)', () => {
  it('muestra ingredientes y tip del detalle en la lista', () => {
    render(<DayEditor templateId="t1" dayNumber={1} items={items} onChanged={vi.fn()} />);
    expect(screen.getByText('Almuerzo: lentejas')).toBeInTheDocument();
    expect(screen.getByText('Zanahoria').closest('ul')?.querySelectorAll('li')).toHaveLength(2);
    expect(screen.getByText('Tip de preparación saludable')).toBeInTheDocument();
  });
});
