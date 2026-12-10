import { describe, expect, it } from 'vitest';
import { ENCUADRES, encuadre } from './encuadres';

describe('encuadre', () => {
  it('toma el nombre del archivo de cualquier ruta', () => {
    expect(encuadre('/img/sports/yoga.jpg')).toBe('50% 50%');
    expect(encuadre('/img/hero.jpg')).toBe('90% 50%');
    expect(encuadre('/img/sports/natacion.jpg?v=2')).toBe('52% 75%');
  });

  it('sin encuadre devuelve undefined (la foto queda centrada)', () => {
    expect(encuadre('/img/lugar-sin-foto.jpg')).toBeUndefined();
    expect(encuadre('')).toBeUndefined();
  });

  it('cada encuadre es un object-position «x% y%»', () => {
    for (const v of Object.values(ENCUADRES)) expect(v).toMatch(/^\d{1,3}% \d{1,3}%$/);
  });

  it('todas las fotos de deportes tienen encuadre', () => {
    for (const id of ['baile', 'boxeo', 'colectivos', 'funcional', 'gimnasios', 'natacion', 'otras', 'yoga']) {
      expect(encuadre(`/img/sports/${id}.jpg`)).toBeDefined();
    }
  });
});
