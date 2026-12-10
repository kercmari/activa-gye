import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError, repo, type NutritionistCard } from '../../data';
import VitrinaNutricionistas from './VitrinaNutricionistas';

vi.mock('../../data', () => ({
  repo: { listNutritionists: vi.fn(), requestNutritionist: vi.fn(), avatarUrl: vi.fn() },
  AppError: class AppError extends Error {
    code: string;
    constructor(code: string, message: string) {
      super(message);
      this.code = code;
      this.name = 'AppError';
    }
  },
}));

const CON_CUPO: NutritionistCard = {
  id: 'n2', full_name: 'Diego Ruiz', avatar_url: null, specialty: 'Nutrición deportiva', years_experience: 1, bio: 'Atiende a deportistas.', has_room: true,
};
const SIN_CUPO: NutritionistCard = {
  id: 'n3', full_name: 'Sofía Lara', avatar_url: 'n3/avatar.jpg', specialty: null, years_experience: 7, bio: null, has_room: false,
};

function renderVitrina(nota?: string) {
  return render(
    <MemoryRouter>
      <VitrinaNutricionistas nota={nota} />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(repo.listNutritionists).mockResolvedValue([CON_CUPO, SIN_CUPO]);
  vi.mocked(repo.avatarUrl).mockResolvedValue('https://ejemplo.test/sofia.png');
});

describe('VitrinaNutricionistas', () => {
  it('muestra cargando mientras llega la lista', () => {
    vi.mocked(repo.listNutritionists).mockReturnValue(new Promise(() => {}));
    renderVitrina();

    expect(screen.getByText('Cargando nutricionistas…')).toBeInTheDocument();
  });

  it('muestra las tarjetas con sus datos, singular y plural de años', async () => {
    renderVitrina();

    const diego = await screen.findByRole('article', { name: 'Diego Ruiz' });
    expect(within(diego).getByText('Nutrición deportiva')).toBeInTheDocument();
    expect(within(diego).getByText('1 año de experiencia')).toBeInTheDocument();
    expect(within(diego).getByText('Atiende a deportistas.')).toBeInTheDocument();
    expect(within(diego).getByText('DR')).toBeInTheDocument();

    const sofia = screen.getByRole('article', { name: 'Sofía Lara' });
    expect(within(sofia).getByText('7 años de experiencia')).toBeInTheDocument();
    // La ruta del bucket se firma y la foto real sale con la URL firmada (nunca la ruta en <img src>).
    await waitFor(() => expect(sofia.querySelector('img')).toHaveAttribute('src', 'https://ejemplo.test/sofia.png'));
    expect(repo.avatarUrl).toHaveBeenCalledWith('n3/avatar.jpg');
  });

  it('sin cupo: el botón dice «Sin cupo por ahora» y está deshabilitado', async () => {
    renderVitrina();

    expect(await screen.findByRole('button', { name: 'Sin cupo por ahora' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Solicitar a Sofía Lara' })).not.toBeInTheDocument();
  });

  it('con cupo: «Solicitar» abre el diálogo con el nombre', async () => {
    const user = userEvent.setup();
    renderVitrina();

    await user.click(await screen.findByRole('button', { name: 'Solicitar a Diego Ruiz' }));
    expect(screen.getByRole('dialog', { name: 'Solicitar a Diego Ruiz' })).toBeInTheDocument();
  });

  it('sin nutricionistas aprobados muestra «Pronto disponible»', async () => {
    vi.mocked(repo.listNutritionists).mockResolvedValue([]);
    renderVitrina();

    expect(await screen.findByText('Pronto disponible')).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('error al cargar: muestra el error con «Reintentar», que vuelve a pedir la lista', async () => {
    vi.mocked(repo.listNutritionists).mockRejectedValueOnce(new AppError('RED', 'No se pudo cargar la lista.'));
    const user = userEvent.setup();
    renderVitrina();

    const alerta = await screen.findByRole('alert');
    expect(within(alerta).getByText('No se pudo cargar la lista.')).toBeInTheDocument();
    await user.click(within(alerta).getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('article', { name: 'Diego Ruiz' })).toBeInTheDocument();
    expect(repo.listNutritionists).toHaveBeenCalledTimes(2);
  });

  it('muestra la nota cuando se pasa', async () => {
    renderVitrina('Puedes cambiar a quién se la envías.');

    expect(await screen.findByText('Puedes cambiar a quién se la envías.')).toBeInTheDocument();
  });
});
