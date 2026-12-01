import { describe, expect, it } from 'vitest';
import type { GuideEntry } from '../../data';
import { consejoDelDia, diaDelPlan } from './guideModel';

function entrada(n: number, over: Partial<GuideEntry> = {}): GuideEntry {
  return {
    id: `e${n}`,
    slug: `e-${n}`,
    category: 'hidratacion',
    title: `Consejo ${n}`,
    summary: null,
    objective: null,
    do_items: [],
    avoid_items: [],
    steps: [],
    source: null,
    published: true,
    sort: n,
    updated_at: '2026-11-01T00:00:00Z',
    ...over,
  };
}

describe('diaDelPlan', () => {
  it('sin fecha de inicio es el día 1', () => {
    expect(diaDelPlan(null, '2026-12-01')).toBe(1);
  });

  it('el mismo día de inicio es el día 1', () => {
    expect(diaDelPlan('2026-11-23', '2026-11-23')).toBe(1);
  });

  it('suma un día por cada día transcurrido', () => {
    expect(diaDelPlan('2026-11-23', '2026-11-24')).toBe(2);
    expect(diaDelPlan('2026-11-23', '2026-11-29')).toBe(7);
  });

  it('da la vuelta el día 8 sin cortarse en semanas', () => {
    expect(diaDelPlan('2026-11-23', '2026-11-30')).toBe(8);
  });

  it('una fecha de inicio futura no da día cero ni negativo', () => {
    expect(diaDelPlan('2026-12-10', '2026-11-30')).toBe(1);
  });

  it('una fecha inválida devuelve el día 1, sin NaN', () => {
    expect(diaDelPlan('no-es-fecha', '2026-11-30')).toBe(1);
  });
});

describe('consejoDelDia', () => {
  const doce = Array.from({ length: 12 }, (_, i) => entrada(i + 1));

  it('el día 1 es la primera publicada por orden', () => {
    expect(consejoDelDia(doce, 1)?.id).toBe('e1');
  });

  it('da la vuelta cuando el día pasa del total de publicadas', () => {
    expect(consejoDelDia(doce, 12)?.id).toBe('e12');
    expect(consejoDelDia(doce, 13)?.id).toBe('e1');
    expect(consejoDelDia(doce, 25)?.id).toBe('e1');
  });

  it('ordena por sort antes de elegir', () => {
    const desordenada = [entrada(3), entrada(1), entrada(2)];
    expect(consejoDelDia(desordenada, 2)?.id).toBe('e2');
  });

  it('ignora las entradas no publicadas', () => {
    const mezcla = [entrada(1, { published: false }), entrada(2), entrada(3)];
    expect(consejoDelDia(mezcla, 1)?.id).toBe('e2');
    expect(consejoDelDia(mezcla, 2)?.id).toBe('e3');
  });

  it('sin entradas o sin publicadas devuelve null', () => {
    expect(consejoDelDia([], 1)).toBeNull();
    expect(consejoDelDia([entrada(1, { published: false })], 1)).toBeNull();
  });
});
