import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from './AuthContext';
import { usePhase } from './SettingsContext';
import { RequirePaciente } from './guards';

vi.mock('./AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('./SettingsContext', () => ({ usePhase: vi.fn() }));

function conRol(role: string | null) {
  vi.mocked(useAuth).mockReturnValue({
    session: role ? ({ user: { id: '1' }, profile: { role } } as never) : null,
    loading: false,
    refresh: async () => {},
  } as never);
}

function renderEn(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route element={<RequirePaciente />}>
          <Route path="/mi-plan/hoy" element={<p>Pantalla de paciente</p>} />
          <Route path="/solicitudes" element={<p>Mensajes del paciente</p>} />
        </Route>
        <Route path="/nutri/solicitudes" element={<p>Panel nutricionista</p>} />
        <Route path="/psico" element={<p>Panel psicólogo</p>} />
        <Route path="/perfil" element={<p>Perfil</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.mocked(usePhase).mockReturnValue(true);
});

describe('RequirePaciente', () => {
  it('paciente entra a Mi plan', () => {
    conRol('usuario');
    renderEn('/mi-plan/hoy');
    expect(screen.getByText('Pantalla de paciente')).toBeInTheDocument();
  });

  it('admin entra (modo QA)', () => {
    conRol('admin');
    renderEn('/mi-plan/hoy');
    expect(screen.getByText('Pantalla de paciente')).toBeInTheDocument();
  });

  it('nutricionista va a sus solicitudes', () => {
    conRol('nutricionista');
    renderEn('/mi-plan/hoy');
    expect(screen.getByText('Panel nutricionista')).toBeInTheDocument();
  });

  it('psicólogo va a sus citas, también desde Mensajes', () => {
    conRol('psicologo');
    renderEn('/solicitudes');
    expect(screen.getByText('Panel psicólogo')).toBeInTheDocument();
  });

  it('nutricionista sin fase 2 va a su perfil', () => {
    vi.mocked(usePhase).mockReturnValue(false);
    conRol('nutricionista');
    renderEn('/mi-plan/hoy');
    expect(screen.getByText('Perfil')).toBeInTheDocument();
  });
});
