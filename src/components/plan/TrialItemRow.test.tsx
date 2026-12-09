import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { TrialItem } from '../../data';
import { TrialItemRow } from './TrialItemRow';

const DETALLE = [
  'Porción: 1 pechuga de pollo.',
  '',
  'Ingredientes:',
  '- 150 g de pechuga',
  '- 1 cucharada de aceite de oliva',
  '- Limón',
  '- Ajo',
  '- Ensalada verde',
  '',
  'Tip de preparación saludable: asa el pollo sin aceite extra.',
].join('\n');

function item(over: Partial<TrialItem> = {}): TrialItem {
  return { id: 'ti-1', at_time: '13:00', kind: 'comida', title: 'Almuerzo: pollo', detail: DETALLE, done: false, ...over };
}

describe('TrialItemRow', () => {
  it('al abrir «Ver detalle» muestra la lista de ingredientes y el tip', async () => {
    const user = userEvent.setup();
    const { container } = render(<TrialItemRow item={item()} disabled={false} onToggle={vi.fn(async () => {})} />);

    expect(container.querySelectorAll('ul > li')).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Ver detalle' }));

    expect(container.querySelectorAll('ul > li')).toHaveLength(5);
    expect(screen.getByText('Tip de preparación saludable')).toBeInTheDocument();
    expect(document.getElementById('detalle-ti-1')).not.toBeNull();
  });

  it('tarjeta compacta: ancho fijo en celular, columna en computadora, título de dos líneas como máximo', () => {
    render(<TrialItemRow item={item({ detail: null })} disabled={false} onToggle={vi.fn(async () => {})} />);
    const li = screen.getByRole('checkbox', { name: /Almuerzo: pollo/ }).closest('li') as HTMLElement;
    expect(li).toHaveClass('h-full', 'w-56', 'shrink-0', 'snap-start', 'md:w-auto');
    expect(screen.getByText('Almuerzo: pollo')).toHaveClass('line-clamp-2', 'text-sm');
  });
});
