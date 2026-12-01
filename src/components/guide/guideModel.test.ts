import { describe, expect, it } from 'vitest';
import type { GuideEntry } from '../../data';
import { consejosDeLaSemana, semanaDelPlan } from './guideModel';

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

function ids(list: GuideEntry[]): string[] {
  return list.map((e) => e.id);
}

describe('consejosDeLaSemana', () => {
  const doce = Array.from({ length: 12 }, (_, i) => entrada(i + 1));

  it('semana 0 muestra las 3 primeras por sort', () => {
    expect(ids(consejosDeLaSemana(doce, 0))).toEqual(['e1', 'e2', 'e3']);
  });

  it('avanza 3 entradas por semana', () => {
    expect(ids(consejosDeLaSemana(doce, 1))).toEqual(['e4', 'e5', 'e6']);
    expect(ids(consejosDeLaSemana(doce, 2))).toEqual(['e7', 'e8', 'e9']);
  });

  it('semana 4 con 12 entradas vuelve a empezar', () => {
    expect(ids(consejosDeLaSemana(doce, 4))).toEqual(['e1', 'e2', 'e3']);
  });

  it('da la vuelta al final de la lista', () => {
    const cinco = Array.from({ length: 5 }, (_, i) => entrada(i + 1));
    expect(ids(consejosDeLaSemana(cinco, 1))).toEqual(['e4', 'e5', 'e1']);
  });

  it('con total 2 muestra 2 sin repetir', () => {
    const dos = [entrada(1), entrada(2)];
    expect(ids(consejosDeLaSemana(dos, 0))).toEqual(['e1', 'e2']);
    // semana 3: inicio (3*3) % 2 = 1; dos entradas distintas, sin repetir
    expect(ids(consejosDeLaSemana(dos, 3))).toEqual(['e2', 'e1']);
  });

  it('con total 1 muestra 1 en cualquier semana', () => {
    const una = [entrada(1)];
    expect(ids(consejosDeLaSemana(una, 0))).toEqual(['e1']);
    expect(ids(consejosDeLaSemana(una, 5))).toEqual(['e1']);
  });

  it('ignora las entradas no publicadas', () => {
    const mezcla = [entrada(1, { published: false }), entrada(2), entrada(3), entrada(4, { published: false }), entrada(5)];
    expect(ids(consejosDeLaSemana(mezcla, 0))).toEqual(['e2', 'e3', 'e5']);
  });

  it('ordena por sort aunque la lista llegue desordenada', () => {
    const desordenada = [entrada(3, { sort: 30 }), entrada(1, { sort: 10 }), entrada(2, { sort: 20 })];
    expect(ids(consejosDeLaSemana(desordenada, 0))).toEqual(['e1', 'e2', 'e3']);
  });

  it('sin entradas publicadas devuelve lista vacía', () => {
    expect(consejosDeLaSemana([entrada(1, { published: false })], 0)).toEqual([]);
    expect(consejosDeLaSemana([], 2)).toEqual([]);
  });
});

describe('semanaDelPlan', () => {
  it('sin semana gratis es 0', () => {
    expect(semanaDelPlan(null, '2026-11-30')).toBe(0);
  });

  it('el día de inicio y los 6 siguientes son la semana 0', () => {
    expect(semanaDelPlan('2026-11-23', '2026-11-23')).toBe(0);
    expect(semanaDelPlan('2026-11-23', '2026-11-29')).toBe(0);
  });

  it('cambia cada 7 días', () => {
    expect(semanaDelPlan('2026-11-23', '2026-11-30')).toBe(1);
    expect(semanaDelPlan('2026-11-23', '2026-12-07')).toBe(2);
  });

  it('una fecha de inicio futura no da semana negativa', () => {
    expect(semanaDelPlan('2026-12-10', '2026-11-30')).toBe(0);
  });

  it('una fecha inválida no da NaN', () => {
    expect(semanaDelPlan('no-es-fecha', '2026-11-30')).toBe(0);
  });
});
