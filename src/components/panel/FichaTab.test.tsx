import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo, type PatientIntake, type Session } from '../../data';
import { useAuth } from '../../auth/AuthContext';
import FichaTab from './FichaTab';

vi.mock('../../auth/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../../data', () => ({
  repo: {
    getMyIntake: vi.fn(),
    saveMyIntake: vi.fn(),
    getIntakePhotoUrl: vi.fn(),
    startMyTrial: vi.fn(),
  },
}));

const SESSION: Session = {
  user: { id: 'u1', email: 'ana@activagye.test' },
  profile: {
    id: 'u1', full_name: 'Ana Pérez', birth_date: '2000-05-10', sex: 'femenino', phone: null, sector_id: null,
    goal: null, activity_level: null, role: 'usuario', created_at: '2026-01-01', updated_at: '2026-01-01',
  },
};

const SAVED: PatientIntake = {
  user_id: 'u1', weight_kg: 70, height_cm: 170, waist_cm: null, goal: 'bajar_peso', activity_level: 'ligero',
  health_notes: null, photo_path: null, consent_photo: false, consent_at: null,
  created_at: '2026-01-01', updated_at: '2026-01-01',
};

function renderTab() {
  return render(
    <MemoryRouter initialEntries={['/mi-plan/ficha']}>
      <Routes>
        <Route path="/mi-plan/ficha" element={<FichaTab />} />
        <Route path="/mi-plan/hoy" element={<p>Pantalla Hoy</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

async function abrirMasDatos() {
  await userEvent.click(screen.getByRole('button', { name: 'Más datos (opcional)' }));
}

async function fillMedidas() {
  await userEvent.type(screen.getByLabelText('Peso (kg)'), '70');
  await userEvent.type(screen.getByLabelText('Estatura (cm)'), '170');
}

beforeEach(() => {
  vi.mocked(useAuth).mockReturnValue({ session: SESSION, loading: false, refresh: vi.fn(async () => {}) });
  vi.mocked(repo.getMyIntake).mockResolvedValue(null);
  vi.mocked(repo.saveMyIntake).mockReset();
  vi.mocked(repo.startMyTrial).mockReset();
  vi.mocked(repo.startMyTrial).mockResolvedValue({} as never);
  vi.mocked(repo.getIntakePhotoUrl).mockResolvedValue(null);
  // jsdom no implementa las URL de objetos de archivo.
  URL.createObjectURL = vi.fn(() => 'blob:vista-previa');
  URL.revokeObjectURL = vi.fn();
});

describe('FichaTab', () => {
  it('valida peso fuera de rango sin llamar a saveMyIntake', async () => {
    renderTab();
    await screen.findByRole('button', { name: 'Guardar mi ficha' });
    await userEvent.type(screen.getByLabelText('Peso (kg)'), '10');
    await userEvent.type(screen.getByLabelText('Estatura (cm)'), '170');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar mi ficha' }));

    expect(await screen.findByText('Ingresa un peso entre 25 y 350 kg.')).toBeInTheDocument();
    expect(repo.saveMyIntake).not.toHaveBeenCalled();
  });

  it('con foto exige consentimiento', async () => {
    renderTab();
    await screen.findByRole('button', { name: 'Guardar mi ficha' });
    await fillMedidas();
    await abrirMasDatos();
    const foto = new File(['imagen'], 'cuerpo.jpg', { type: 'image/jpeg' });
    await userEvent.upload(screen.getByLabelText(/Elegir foto/), foto);
    // Se cierra «Más datos»: el error del consentimiento la vuelve a abrir.
    await userEvent.click(screen.getByRole('button', { name: 'Más datos (opcional)' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar mi ficha' }));

    expect(await screen.findByText('Para guardar la foto debes aceptar el consentimiento.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Más datos (opcional)' })).toHaveAttribute('aria-expanded', 'true');
    expect(repo.saveMyIntake).not.toHaveBeenCalled();
  });

  it('a la vista solo los datos clave; «Más datos» empieza cerrado', async () => {
    renderTab();
    await screen.findByRole('button', { name: 'Guardar mi ficha' });
    for (const campo of ['Nombre completo', 'Fecha de nacimiento', 'Género', 'Peso (kg)', 'Estatura (cm)', 'Objetivo (opcional)']) {
      expect(screen.getByLabelText(campo)).toBeVisible();
    }
    expect(screen.getByRole('button', { name: 'Más datos (opcional)' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByLabelText('Cintura (cm, opcional)')).not.toBeVisible();
    expect(screen.getByLabelText(/Alergias o comidas que no comes/)).not.toBeVisible();
    await abrirMasDatos();
    expect(screen.getByLabelText('Cintura (cm, opcional)')).toBeVisible();
  });

  it('primera ficha: guarda, crea la semana y lleva a Hoy', async () => {
    vi.mocked(repo.saveMyIntake).mockResolvedValue(SAVED);
    renderTab();
    await screen.findByRole('button', { name: 'Guardar mi ficha' });
    await fillMedidas();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar mi ficha' }));

    expect(await screen.findByText('Pantalla Hoy')).toBeInTheDocument();
    expect(repo.startMyTrial).toHaveBeenCalledTimes(1);
    expect(repo.saveMyIntake).toHaveBeenCalledWith(expect.objectContaining({
      full_name: 'Ana Pérez',
      birth_date: '2000-05-10',
      sex: 'femenino',
      weight_kg: 70,
      height_cm: 170,
      photo: null,
      remove_photo: false,
      consent_photo: false,
    }));
  });

  it('primera ficha: si no se puede crear la semana, igual lleva a Hoy', async () => {
    vi.mocked(repo.saveMyIntake).mockResolvedValue(SAVED);
    vi.mocked(repo.startMyTrial).mockRejectedValue(Object.assign(new Error('x'), { code: 'REQUIERE_NUTRICIONISTA' }));
    renderTab();
    await screen.findByRole('button', { name: 'Guardar mi ficha' });
    await fillMedidas();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar mi ficha' }));

    expect(await screen.findByText('Pantalla Hoy')).toBeInTheDocument();
  });

  it('editar una ficha existente muestra Guardado y no crea semana ni cambia de página', async () => {
    vi.mocked(repo.getMyIntake).mockResolvedValue(SAVED);
    vi.mocked(repo.saveMyIntake).mockResolvedValue({ ...SAVED, weight_kg: 71 });
    renderTab();
    await screen.findByRole('button', { name: 'Guardar mi ficha' });
    await waitFor(() => expect(screen.getByLabelText('Peso (kg)')).toHaveValue('70'));
    await userEvent.clear(screen.getByLabelText('Peso (kg)'));
    await userEvent.type(screen.getByLabelText('Peso (kg)'), '71');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar mi ficha' }));

    expect(await screen.findByText('Guardado')).toBeInTheDocument();
    expect(repo.startMyTrial).not.toHaveBeenCalled();
    expect(screen.queryByText('Pantalla Hoy')).not.toBeInTheDocument();
    expect(screen.getByText('Tu estado inicial')).toBeInTheDocument();
  });

  it('envía alergias y condiciones', async () => {
    vi.mocked(repo.saveMyIntake).mockResolvedValue({ ...SAVED, allergies: 'maní', conditions: ['diabetes'] });
    renderTab();
    await screen.findByRole('button', { name: 'Guardar mi ficha' });
    await fillMedidas();
    await abrirMasDatos();
    await userEvent.type(screen.getByLabelText(/Alergias o comidas que no comes/), 'maní');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Diabetes' }));
    expect(screen.getByText(/una nutricionista arma tu plan en lugar del plan automático/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar mi ficha' }));

    expect(await screen.findByText('Pantalla Hoy')).toBeInTheDocument();
    expect(repo.saveMyIntake).toHaveBeenCalledWith(expect.objectContaining({
      allergies: 'maní',
      conditions: ['diabetes'],
    }));
  });

  it('menor de 18 no ve el campo de foto', async () => {
    renderTab();
    await screen.findByRole('button', { name: 'Guardar mi ficha' });
    const hace10 = `${new Date().getFullYear() - 10}-01-01`;
    fireEvent.change(screen.getByLabelText('Fecha de nacimiento'), { target: { value: hace10 } });

    expect(screen.getByText('La foto solo está disponible para mayores de 18 años.')).toBeInTheDocument();
    expect(screen.queryByLabelText(/Elegir foto/)).not.toBeInTheDocument();
  });

  it('muestra el error de carga con Reintentar', async () => {
    vi.mocked(repo.getMyIntake).mockRejectedValueOnce(new Error('x'));
    renderTab();
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal. Inténtalo de nuevo.');
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  it('muestra el estado inicial de una ficha guardada', async () => {
    vi.mocked(repo.getMyIntake).mockResolvedValue(SAVED);
    renderTab();
    expect(await screen.findByText('Tu estado inicial')).toBeInTheDocument();
    expect(screen.getByText(/Peso saludable|Sobrepeso|Bajo peso|Obesidad/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Peso (kg)')).toHaveValue('70'));
  });
});
