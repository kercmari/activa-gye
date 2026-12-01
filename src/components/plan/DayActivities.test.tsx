import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { TrialItem } from '../../data';
import DayActivities from './DayActivities';

const CON_FORMATO = [
  'Porción: 1 taza de quinua.',
  '',
  'Ingredientes:',
  '- 1 taza de quinua',
  '- 2 tazas de agua',
  '- Cebolla',
  '',
  'Tip de preparación saludable: tuesta la quinua antes de cocinarla.',
].join('\n');

const items: TrialItem[] = [
  { id: 'a', at_time: '13:00', kind: 'comida', title: 'Almuerzo: quinua', detail: CON_FORMATO, done: false },
  { id: 'b', at_time: '10:30', kind: 'habito', title: 'Tomar agua', detail: null, done: true },
];

describe('DayActivities', () => {
  it('muestra la lista de ingredientes y el tip de la comida', () => {
    render(<DayActivities items={items} busyId={null} onToggle={vi.fn()} />);
    expect(screen.getByText('Cebolla').closest('ul')?.querySelectorAll('li')).toHaveLength(3);
    expect(screen.getByText('Tip de preparación saludable')).toBeInTheDocument();
  });

  it('una actividad sin detalle no pinta lista', () => {
    const { container } = render(<DayActivities items={[items[1]]} busyId={null} onToggle={vi.fn()} />);
    expect(container.querySelectorAll('ul > li')).toHaveLength(0);
    expect(screen.getByText('Tomar agua')).toBeInTheDocument();
  });
});
