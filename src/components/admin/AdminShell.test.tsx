import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { repo } from '../../data';
import AdminShell from './AdminShell';

vi.mock('../../data', () => ({
  repo: {
    adminListCareRequests: vi.fn(),
    adminSubscriptionsOverview: vi.fn(),
    adminPendingNutritionists: vi.fn(),
  },
}));

const h = vi.hoisted(() => ({
  role: 'nutricionista' as 'nutricionista' | 'admin',
  phase2: true,
  phase3: true,
  dueña: true,
}));

vi.mock('../../auth/SettingsContext', () => ({
  usePhase: (n: number) => (n === 2 ? h.phase2 : n === 3 ? h.phase3 : true),
}));

vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { id: 'x', email: 'x@activagye.test' }, profile: { role: h.role, manages_phases: h.dueña } },
    loading: false,
    refresh: async () => {},
  }),
}));

function renderShell() {
  return render(
    <MemoryRouter>
      <AdminShell title="Prueba">
        <p>Contenido</p>
      </AdminShell>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  h.role = 'nutricionista';
  h.phase2 = true;
  h.phase3 = true;
  h.dueña = true;
});

describe('AdminShell', () => {
  it('nutricionista no ve Lugares, Mensajes ni Usuarios', () => {
    renderShell();

    expect(screen.queryByRole('link', { name: 'Lugares' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Mensajes' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Usuarios' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Fases' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Panel nutricionista' })).toBeInTheDocument();
  });

  it('con fases 2 y 3 apagadas no muestra Pagos, Datos de lugares ni Panel nutricionista', () => {
    h.role = 'admin';
    h.phase2 = false;
    h.phase3 = false;
    h.dueña = true;
    renderShell();

    expect(screen.queryByRole('link', { name: 'Pagos' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Datos de lugares' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Panel nutricionista' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Fases' })).toBeInTheDocument();
  });

  it('admin ve todas las secciones', () => {
    h.role = 'admin';
    renderShell();

    expect(screen.getByRole('link', { name: 'Lugares' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mensajes' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Usuarios' })).toBeInTheDocument();
  });

  it('Aprobaciones va primero después de Resumen y lleva a /admin/aprobaciones', () => {
    h.role = 'admin';
    renderShell();

    const nav = screen.getByRole('navigation', { name: 'Panel de administración' });
    const nombres = within(nav).getAllByRole('link').map((a) => a.textContent ?? '').filter((n) => !n.startsWith('← Volver'));
    expect(nombres[0]).toBe('Resumen');
    expect(nombres[1]).toMatch(/^Aprobaciones/);
    expect(within(nav).getByRole('link', { name: /Aprobaciones/ })).toHaveAttribute('href', '/admin/aprobaciones');
  });

  it('con manages_phases true se ve «Fases» en el menú', () => {
    h.role = 'admin';
    h.dueña = true;
    renderShell();

    expect(screen.getByRole('link', { name: 'Fases' })).toHaveAttribute('href', '/admin/fases');
  });

  it('admin sin manages_phases no ve «Fases» en el menú, pero sí el resto del panel', () => {
    h.role = 'admin';
    h.dueña = false;
    renderShell();

    expect(screen.queryByRole('link', { name: 'Fases' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Lugares' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Usuarios' })).toBeInTheDocument();
  });

  it('admin ve «Solicitudes de nutricionista» con el contador de abiertas (no cuenta las aceptadas)', async () => {
    h.role = 'admin';
    vi.mocked(repo.adminListCareRequests).mockResolvedValue([
      { id: 'a', status: 'abierta' }, { id: 'b', status: 'abierta' }, { id: 'c', status: 'aceptada' },
    ] as never);
    renderShell();

    const enlace = screen.getByRole('link', { name: /Solicitudes de nutricionista/ });
    expect(enlace).toHaveAttribute('href', '/admin/solicitudes');
    expect(await within(enlace).findByText('2')).toBeInTheDocument();
  });

  it('nutricionista no ve «Solicitudes de nutricionista» y con la fase 2 apagada tampoco', () => {
    renderShell();
    expect(screen.queryByRole('link', { name: /Solicitudes de nutricionista/ })).not.toBeInTheDocument();

    h.role = 'admin';
    h.phase2 = false;
    renderShell();
    expect(screen.queryByRole('link', { name: /Solicitudes de nutricionista/ })).not.toBeInTheDocument();
  });
});
