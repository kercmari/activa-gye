import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ConfirmDialog from './ConfirmDialog';

const base = {
  title: 'Borrar plantilla',
  text: 'Esta acción no se puede deshacer.',
  confirmLabel: 'Sí, borrar',
};

describe('ConfirmDialog', () => {
  it('se anuncia como diálogo y pone el foco en Cancelar de inmediato', () => {
    render(<ConfirmDialog {...base} onConfirm={() => {}} onCancel={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Borrar plantilla' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  });

  it('Escape cancela', async () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog {...base} onConfirm={() => {}} onCancel={onCancel} />);
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('Escape no cancela mientras procesa', async () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog {...base} busy onConfirm={() => {}} onCancel={onCancel} />);
    await userEvent.keyboard('{Escape}');
    expect(onCancel).not.toHaveBeenCalled();
  });
});
