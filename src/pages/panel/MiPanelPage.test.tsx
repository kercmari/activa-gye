import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '../../data';
import { useAuth } from '../../auth/AuthContext';
import MiPanelPage, { destinoMiPanel } from './MiPanelPage';

vi.mock('../../auth/AuthContext', () => ({ useAuth: vi.fn() }));

function sesion(role: Session['profile']['role']): Session {
  return {
    user: { id: 'u1', email: 'ana@activagye.test' },
    profile: {
      id: 'u1', full_name: 'Ana Pérez', birth_date: '2000-05-10', sex: 'femenino', phone: null, sector_id: null,
      goal: null, activity_level: null, role, created_at: '2026-01-01', updated_at: '2026-01-01',
    },
  };
}

function Donde() {
  const l = useLocation();
  return <p>EN:{l.pathname}{l.search}</p>;
}

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/mi-panel" element={<MiPanelPage />} />
        <Route path="*" element={<Donde />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.mocked(useAuth).mockReturnValue({ session: sesion('usuario'), loading: false, refresh: vi.fn(async () => {}) });
});

describe('destinoMiPanel', () => {
  it('paciente: cada pestaña vieja lleva a su lugar en Mi plan o Solicitudes', () => {
    expect(destinoMiPanel('usuario', null)).toBe('/mi-plan/ficha');
    expect(destinoMiPanel('usuario', 'ficha')).toBe('/mi-plan/ficha');
    expect(destinoMiPanel('usuario', 'calendario')).toBe('/mi-plan/progreso');
    expect(destinoMiPanel('usuario', 'pagos')).toBe('/mi-plan/suscripcion');
    expect(destinoMiPanel('usuario', 'profesionales')).toBe('/solicitudes');
    expect(destinoMiPanel('usuario', 'nutricionista')).toBe('/solicitudes');
    expect(destinoMiPanel('usuario', 'otra')).toBe('/mi-plan/ficha');
  });

  it('cada profesional va a su panel y la administración a sus citas', () => {
    expect(destinoMiPanel('psicologo', 'pagos')).toBe('/psico');
    expect(destinoMiPanel('nutricionista', null)).toBe('/nutri');
    expect(destinoMiPanel('admin', 'profesionales')).toBe('/admin/citas');
  });
});

describe('MiPanelPage (redirección)', () => {
  it('/mi-panel?tab=pagos → /mi-plan/suscripcion', () => {
    renderAt('/mi-panel?tab=pagos');
    expect(screen.getByText('EN:/mi-plan/suscripcion')).toBeInTheDocument();
  });

  it('/mi-panel sin pestaña → /mi-plan/ficha', () => {
    renderAt('/mi-panel');
    expect(screen.getByText('EN:/mi-plan/ficha')).toBeInTheDocument();
  });

  it('conserva los demás parámetros y quita «tab»', () => {
    renderAt('/mi-panel?tab=calendario&dia=2026-12-07');
    expect(screen.getByText('EN:/mi-plan/progreso?dia=2026-12-07')).toBeInTheDocument();
  });

  it('el psicólogo va a /psico', () => {
    vi.mocked(useAuth).mockReturnValue({ session: sesion('psicologo'), loading: false, refresh: vi.fn(async () => {}) });
    renderAt('/mi-panel');
    expect(screen.getByText('EN:/psico')).toBeInTheDocument();
  });

  it('sin sesión no muestra nada', () => {
    vi.mocked(useAuth).mockReturnValue({ session: null, loading: false, refresh: vi.fn(async () => {}) });
    const { container } = renderAt('/mi-panel');
    expect(container).toBeEmptyDOMElement();
  });
});
