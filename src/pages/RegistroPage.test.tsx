import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo, type Session } from '../data';
import { AppError } from '../data/types';
import { AuthProvider } from '../auth/AuthContext';
import RegistroPage from './RegistroPage';

const ajustes = vi.hoisted(() => ({
  settings: { phase1: true, phase2: false, phase3: false, patient_limit: 5, patients_count: 0 },
}));

vi.mock('../auth/SettingsContext', () => ({
  useSettings: () => ({ settings: ajustes.settings, loading: false, reload: async () => {} }),
}));

vi.mock('../data', () => ({
  repo: { getSession: vi.fn(), onAuthChange: vi.fn(() => () => {}), signUp: vi.fn(), resendSignupConfirmation: vi.fn(async () => {}) },
}));

const SESSION: Session = {
  user: { id: 'u2', email: 'ana@correo.com' },
  profile: {
    id: 'u2', full_name: 'Ana Pérez', birth_date: '2000-05-10', sex: null, phone: null, sector_id: null,
    goal: null, activity_level: null, role: 'usuario', created_at: '2026-01-01', updated_at: '2026-01-01',
  },
};

let current: Session | null = null;

function LocationProbe() {
  const loc = useLocation();
  return <p>PANEL:{loc.pathname}</p>;
}

function renderPage(url = '/registro') {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path="/registro" element={<RegistroPage />} />
          <Route path="/mi-plan/ficha" element={<LocationProbe />} />
          <Route path="/perfil" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

const foto = () => new File(['x'], 'yo.jpg', { type: 'image/jpeg' });

async function fillBase(user: ReturnType<typeof userEvent.setup>, confirm: string) {
  await user.type(screen.getByLabelText('Nombre completo'), 'Ana Pérez');
  await user.type(screen.getByLabelText('Correo electrónico'), 'ana@correo.com');
  await user.type(screen.getByLabelText('Contraseña'), 'Clave-segura-1');
  await user.type(screen.getByLabelText('Confirmar contraseña'), confirm);
  fireEvent.change(screen.getByLabelText('Fecha de nacimiento'), { target: { value: '2000-05-10' } });
}

async function subirFoto(user: ReturnType<typeof userEvent.setup>) {
  await user.upload(screen.getByLabelText(/Elegir foto/), foto());
}

describe('RegistroPage', () => {
  beforeEach(() => {
    ajustes.settings = { phase1: true, phase2: false, phase3: false, patient_limit: 5, patients_count: 0 };
    current = null;
    vi.mocked(repo.getSession).mockImplementation(async () => current);
    vi.mocked(repo.signUp).mockReset();
    vi.mocked(repo.signUp).mockImplementation(async () => {
      current = SESSION;
      return SESSION;
    });
  });

  it('valida contraseñas distintas y términos sin llamar a signUp', async () => {
    const user = userEvent.setup();
    renderPage();
    await fillBase(user, 'otra-clave-2');
    await subirFoto(user);
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(screen.getByText('Las contraseñas no coinciden.')).toBeInTheDocument();
    expect(screen.getByText('Debes aceptar los términos y la política de privacidad para continuar.')).toBeInTheDocument();
    expect(repo.signUp).not.toHaveBeenCalled();
  });

  it('registro sin foto muestra «Agrega una foto tuya.» y no llama a signUp', async () => {
    const user = userEvent.setup();
    renderPage();
    await fillBase(user, 'Clave-segura-1');
    await user.click(screen.getByLabelText('Acepto los términos y la política de privacidad'));
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(screen.getByText('Agrega una foto tuya.')).toBeInTheDocument();
    expect(repo.signUp).not.toHaveBeenCalled();
  });

  it('una foto que no es JPG, PNG o WebP muestra el error debajo de su campo', async () => {
    renderPage();
    // fireEvent: user.upload filtraría el GIF por el atributo accept y no llegaría al campo.
    fireEvent.change(screen.getByLabelText(/Elegir foto/), { target: { files: [new File(['x'], 'nota.gif', { type: 'image/gif' })] } });
    expect(screen.getByRole('alert')).toHaveTextContent('La foto debe ser JPG, PNG o WebP de hasta 5 MB.');
  });

  it('registro de paciente exitoso navega a /mi-plan/ficha y envía la foto y el tipo', async () => {
    const user = userEvent.setup();
    renderPage();
    await fillBase(user, 'Clave-segura-1');
    await subirFoto(user);
    await user.click(screen.getByLabelText('Acepto los términos y la política de privacidad'));
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(await screen.findByText('PANEL:/mi-plan/ficha')).toBeInTheDocument();
    expect(repo.signUp).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'ana@correo.com', full_name: 'Ana Pérez', birth_date: '2000-05-10', account_type: 'paciente', photo: expect.any(File) }),
    );
  });

  it('cupo lleno deshabilita Crear cuenta para pacientes', async () => {
    ajustes.settings = { phase1: true, phase2: false, phase3: false, patient_limit: 5, patients_count: 5 };
    renderPage();
    expect(screen.getByText('Por ahora no hay cupos para nuevos pacientes.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeDisabled();
    expect(repo.signUp).not.toHaveBeenCalled();
  });

  it('?tipo=nutricionista preselecciona la opción y el cupo lleno no bloquea', async () => {
    ajustes.settings = { phase1: true, phase2: false, phase3: false, patient_limit: 5, patients_count: 5 };
    renderPage('/registro?tipo=nutricionista');
    expect(screen.getByRole('radio', { name: /Soy nutricionista/ })).toBeChecked();
    expect(screen.getByRole('status')).toHaveTextContent('Tu cuenta de nutricionista queda en revisión.');
    expect(screen.queryByText('Por ahora no hay cupos para nuevos pacientes.')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeEnabled();
  });

  it('nutricionista con cupo lleno envía y va a /perfil', async () => {
    ajustes.settings = { phase1: true, phase2: false, phase3: false, patient_limit: 5, patients_count: 5 };
    const user = userEvent.setup();
    renderPage('/registro?tipo=nutricionista');
    await fillBase(user, 'Clave-segura-1');
    await subirFoto(user);
    await user.click(screen.getByLabelText('Acepto los términos y la política de privacidad'));
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(await screen.findByText('PANEL:/perfil')).toBeInTheDocument();
    expect(repo.signUp).toHaveBeenCalledWith(expect.objectContaining({ account_type: 'nutricionista' }));
  });

  it('muestra los cupos disponibles cuando la fase 3 está apagada', async () => {
    ajustes.settings = { phase1: true, phase2: false, phase3: false, patient_limit: 5, patients_count: 2 };
    renderPage();
    expect(screen.getByText('Cupos disponibles: 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeEnabled();
  });

  it('CORREO_SIN_CONFIRMAR muestra el aviso con role status y el enlace a ingresar', async () => {
    vi.mocked(repo.signUp).mockRejectedValue(new AppError('CORREO_SIN_CONFIRMAR', 'Revisa tu correo para confirmar la cuenta y luego inicia sesión.'));
    const user = userEvent.setup();
    renderPage();
    await fillBase(user, 'Clave-segura-1');
    await subirFoto(user);
    await user.click(screen.getByLabelText('Acepto los términos y la política de privacidad'));
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Te enviamos un enlace para confirmar tu cuenta a ana@correo.com');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a ingresar' })).toHaveAttribute('href', '/ingresar');
    expect(screen.getByRole('button', { name: 'Reenviar correo' })).toBeInTheDocument();
  });

  it('CORREO_EN_USO dice que ya existe la cuenta y ofrece ingresar o recuperar la contraseña', async () => {
    vi.mocked(repo.signUp).mockRejectedValue(new AppError('CORREO_EN_USO', 'Ya existe una cuenta con este correo. Por favor ingresa con tus credenciales.'));
    const user = userEvent.setup();
    renderPage();
    await fillBase(user, 'Clave-segura-1');
    await subirFoto(user);
    await user.click(screen.getByLabelText('Acepto los términos y la política de privacidad'));
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Ya existe una cuenta con este correo. Por favor ingresa con tus credenciales.');
    expect(within(alerta).getByRole('link', { name: 'Ingresar' })).toHaveAttribute('href', '/ingresar');
    expect(within(alerta).getByRole('link', { name: '¿Olvidaste tu contraseña?' })).toHaveAttribute('href', '/recuperar');
  });

  it('sin la fase 3 no hay opción de psicólogo, ni siquiera con ?tipo=psicologo', () => {
    renderPage('/registro?tipo=psicologo');
    expect(screen.queryByRole('radio', { name: /Soy psicólogo/ })).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Soy paciente/ })).toBeChecked();
    expect(screen.queryByLabelText('Especialidad')).not.toBeInTheDocument();
  });

  it('con la fase 3 aparece «Soy psicólogo» y ?tipo=psicologo la preselecciona', () => {
    ajustes.settings = { phase1: true, phase2: false, phase3: true, patient_limit: 5, patients_count: 0 };
    renderPage('/registro?tipo=psicologo');
    expect(screen.getByRole('radio', { name: /Soy psicólogo/ })).toBeChecked();
    expect(screen.getByLabelText('Especialidad')).toBeInTheDocument();
    expect(screen.getByLabelText('Años de experiencia')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Tu cuenta de psicólogo queda en revisión.');
  });

  it('psicólogo valida especialidad y años antes de llamar a signUp', async () => {
    ajustes.settings = { phase1: true, phase2: false, phase3: true, patient_limit: 5, patients_count: 0 };
    const user = userEvent.setup();
    renderPage('/registro?tipo=psicologo');
    await fillBase(user, 'Clave-segura-1');
    await subirFoto(user);
    await user.type(screen.getByLabelText('Especialidad'), 'ab');
    await user.type(screen.getByLabelText('Años de experiencia'), '61');
    await user.click(screen.getByLabelText('Acepto los términos y la política de privacidad'));
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(screen.getByText('Escribe tu especialidad (de 3 a 80 letras).')).toBeInTheDocument();
    expect(screen.getByText('Escribe tus años de experiencia (de 0 a 60).')).toBeInTheDocument();
    expect(repo.signUp).not.toHaveBeenCalled();
  });

  it('registro de psicólogo llama a signUp con account_type psicologo y sus campos', async () => {
    ajustes.settings = { phase1: true, phase2: false, phase3: true, patient_limit: 5, patients_count: 0 };
    const user = userEvent.setup();
    renderPage('/registro?tipo=psicologo');
    await fillBase(user, 'Clave-segura-1');
    await subirFoto(user);
    await user.type(screen.getByLabelText('Especialidad'), 'Psicología clínica');
    await user.type(screen.getByLabelText('Años de experiencia'), '6');
    await user.click(screen.getByLabelText('Acepto los términos y la política de privacidad'));
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(await screen.findByText('PANEL:/perfil')).toBeInTheDocument();
    expect(repo.signUp).toHaveBeenCalledWith(expect.objectContaining({
      account_type: 'psicologo', specialty: 'Psicología clínica', years_experience: 6, photo: expect.any(File),
    }));
  });
});
