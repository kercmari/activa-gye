import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import MealDetail, { parseMealDetail } from './MealDetail';

const CON_FORMATO = [
  'Porción: 1 taza de avena cocida con fruta.',
  '',
  'Ingredientes:',
  '- 50 g de avena',
  '- 1 taza de leche descremada',
  '- 1 plátano',
  '- 1 cucharadita de canela',
  '- 10 g de nueces',
  '',
  'Tip de preparación saludable: cocina la avena con agua y termina con la leche para bajar el azúcar.',
].join('\n');

describe('parseMealDetail', () => {
  it('separa porción, ingredientes y tip del formato fijo', () => {
    const r = parseMealDetail(CON_FORMATO);
    expect(r.intro).toBe('Porción: 1 taza de avena cocida con fruta.');
    expect(r.ingredients).toEqual([
      '50 g de avena',
      '1 taza de leche descremada',
      '1 plátano',
      '1 cucharadita de canela',
      '10 g de nueces',
    ]);
    expect(r.tip).toBe('cocina la avena con agua y termina con la leche para bajar el azúcar.');
  });

  it('un texto sin formato se devuelve como porción, sin ingredientes ni tip', () => {
    const texto = 'Línea uno\nLínea dos';
    expect(parseMealDetail(texto)).toEqual({ intro: texto, ingredients: [], tip: null });
  });

  it('con ingredientes pero sin tip, el tip es null', () => {
    const r = parseMealDetail('Porción: 2 huevos.\n\nIngredientes:\n- 2 huevos\n- 1 tomate');
    expect(r.intro).toBe('Porción: 2 huevos.');
    expect(r.ingredients).toEqual(['2 huevos', '1 tomate']);
    expect(r.tip).toBeNull();
  });
});

describe('MealDetail', () => {
  it('pinta la porción, la lista de ingredientes y el tip', () => {
    render(<MealDetail text={CON_FORMATO} />);
    expect(screen.getByText('Porción: 1 taza de avena cocida con fruta.')).toBeInTheDocument();
    expect(screen.getByText('Ingredientes')).toBeInTheDocument();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(5);
    expect(items[0]).toHaveTextContent('50 g de avena');
    expect(screen.getByText('Tip de preparación saludable')).toBeInTheDocument();
    expect(screen.getByText(/cocina la avena con agua/)).toBeInTheDocument();
  });

  it('el tip va en el recuadro verde', () => {
    const { container } = render(<MealDetail text={CON_FORMATO} />);
    const box = container.querySelector('.bg-emerald-50');
    expect(box).not.toBeNull();
    expect(within(box as HTMLElement).getByText('Tip de preparación saludable')).toBeInTheDocument();
  });

  it('sin formato muestra el texto como antes, sin lista', () => {
    render(<MealDetail text="Una porción de pollo a la plancha." id="detalle-x" />);
    expect(screen.getByText('Una porción de pollo a la plancha.')).toBeInTheDocument();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    expect(document.getElementById('detalle-x')).not.toBeNull();
  });

  it('pasa el id al contenedor del formato', () => {
    const { container } = render(<MealDetail text={CON_FORMATO} id="detalle-y" />);
    expect(container.querySelector('#detalle-y')).not.toBeNull();
  });
});
