import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import type { Psicologo } from '../../data/psicologos';
import PsicologoCard from './PsicologoCard';

const psicologo: Psicologo = {
  id: 'test-1',
  nombre: 'Valeria Mendoza',
  especialidad: 'Ansiedad y estrés',
  pacientes: 212,
  anios: 9,
  calificacion: 4.9,
  instagram: '@demo.valeria',
};

describe('PsicologoCard', () => {
  it('muestra nombre, especialidad y calificación con coma decimal', () => {
    render(
      <MemoryRouter>
        <PsicologoCard psicologo={psicologo} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('article', { name: 'Valeria Mendoza' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Valeria Mendoza' })).toBeInTheDocument();
    expect(screen.getByText('Ansiedad y estrés')).toBeInTheDocument();
    expect(screen.getByText('4,9')).toBeInTheDocument();
    expect(screen.getByText('Calificación')).toBeInTheDocument();
  });

  it('el enlace Contactar lleva a /contacto con aria-label', () => {
    render(
      <MemoryRouter>
        <PsicologoCard psicologo={psicologo} />
      </MemoryRouter>,
    );
    const link = screen.getByRole('link', { name: 'Contactar a Valeria Mendoza' });
    expect(link).toHaveAttribute('href', '/contacto');
  });

  it('muestra las iniciales del avatar', () => {
    render(
      <MemoryRouter>
        <PsicologoCard psicologo={{ ...psicologo, nombre: 'Andrés Cedeño Loor' }} />
      </MemoryRouter>,
    );
    const article = screen.getByRole('article', { name: 'Andrés Cedeño Loor' });
    expect(within(article).getByText('AC')).toBeInTheDocument();
  });
});
