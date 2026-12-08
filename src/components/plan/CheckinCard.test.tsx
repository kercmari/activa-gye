import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DailyCheckin } from '../../data';
import { CheckinCard } from './CheckinCard';

const saveTodayCheckin = vi.hoisted(() => vi.fn());
vi.mock('../../data', () => ({
  repo: { saveTodayCheckin },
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
  beforeEach(() => saveTodayCheckin.mockReset());

  it('sin registro: solo las 5 caritas, sin agua ni botón de guardar, raíz enfocable', () => {
    const { container } = render(<CheckinCard checkin={null} onSaved={() => undefined} />);
    const raiz = container.querySelector('#registro-de-hoy') as HTMLElement;
    expect(raiz).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('heading', { name: '¿Cómo te sientes hoy?' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /de 5,/ })).toHaveLength(5);
    expect(screen.queryByRole('button', { name: /Guardar/ })).not.toBeInTheDocument();
    expect(container.textContent ?? '').not.toMatch(/agua|vasos/i);
  });

  it('un toque guarda y avisa con el registro guardado', async () => {
    const onSaved = vi.fn();
    saveTodayCheckin.mockResolvedValueOnce(guardado);
    render(<CheckinCard checkin={null} onSaved={onSaved} />);
    await userEvent.click(screen.getByRole('button', { name: '5 de 5, Muy bien' }));
    expect(saveTodayCheckin).toHaveBeenCalledWith({ mood: 5, weight_kg: null, water_glasses: null, note: null });
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(guardado));
  });

  it('error al guardar: lo dice', async () => {
    saveTodayCheckin.mockRejectedValueOnce(new Error('Sin conexión'));
    render(<CheckinCard checkin={null} onSaved={() => undefined} />);
    await userEvent.click(screen.getByRole('button', { name: '3 de 5, Regular' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal');
  });

  it('guardado: una línea «Hoy te sientes» con «Cambiar», sin la palabra «chequeo»', () => {
    const { container } = render(<CheckinCard checkin={guardado} onSaved={() => undefined} />);
    expect(screen.getByRole('heading', { name: 'Hoy te sientes Bien' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cambiar' })).toBeInTheDocument();
    expect(screen.getByText('64,5 kg')).toBeInTheDocument();
    expect(container.textContent ?? '').not.toMatch(/chequeo|agua|vasos/i);
  });

  it('«Cambiar peso o nota» guarda peso y nota con el ánimo actual y conserva el agua previa', async () => {
    saveTodayCheckin.mockResolvedValueOnce(guardado);
    render(<CheckinCard checkin={guardado} onSaved={() => undefined} />);
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar peso o nota' }));
    const peso = screen.getByLabelText('Peso (kg)');
    await userEvent.clear(peso);
    await userEvent.type(peso, '63,8');
    await userEvent.type(screen.getByLabelText('Nota'), 'Caminé');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(saveTodayCheckin).toHaveBeenCalledWith({ mood: 4, weight_kg: 63.8, water_glasses: 6, note: 'Caminé' });
  });

  it('peso fuera de rango: no guarda y lo dice', async () => {
    render(<CheckinCard checkin={{ ...guardado, weight_kg: null }} onSaved={() => undefined} />);
    await userEvent.click(screen.getByRole('button', { name: 'Agregar peso o nota' }));
    await userEvent.type(screen.getByLabelText('Peso (kg)'), '5');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Revisa el peso');
    expect(saveTodayCheckin).not.toHaveBeenCalled();
  });
});
