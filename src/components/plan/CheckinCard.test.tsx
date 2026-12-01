import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { DailyCheckin } from '../../data';
import { CheckinCard } from './CheckinCard';

vi.mock('../../data', () => ({
  repo: {
    saveTodayCheckin: vi.fn(),
  },
}));

const guardado: DailyCheckin = {
  id: 'c1',
  checkin_date: '2026-11-21',
  mood: 4,
  weight_kg: 64.5,
  water_glasses: 6,
  note: null,
  created_at: '2026-11-21T13:00:00Z',
};

describe('CheckinCard (registro de hoy)', () => {
  it('sin registro: formulario con el botón «Guardar mi registro de hoy» y raíz enfocable', () => {
    const { container } = render(<CheckinCard checkin={null} onSaved={() => undefined} />);
    const raiz = container.querySelector('#registro-de-hoy') as HTMLElement;
    expect(raiz).toBeInTheDocument();
    expect(raiz).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('heading', { name: '¿Cómo te sientes hoy?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar mi registro de hoy' })).toBeInTheDocument();
  });

  it('con registro guardado: el título dice «Registro de hoy guardado» y no aparece la palabra «chequeo»', () => {
    const { container } = render(<CheckinCard checkin={guardado} onSaved={() => undefined} />);
    expect(container.querySelector('#registro-de-hoy')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Registro de hoy guardado' })).toBeInTheDocument();
    expect(container.textContent ?? '').not.toMatch(/chequeo/i);
  });
});
