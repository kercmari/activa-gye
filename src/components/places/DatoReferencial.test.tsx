import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import DatoReferencial from './DatoReferencial';

describe('DatoReferencial', () => {
  it('muestra la nota con su texto exacto como role="note"', () => {
    render(<DatoReferencial />);
    const nota = screen.getByRole('note');
    expect(nota).toHaveTextContent('Dato referencial · confirma con el lugar');
  });
});
