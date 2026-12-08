import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo, type AppointmentSummary } from '../../data';
import { CitasPanel, separarCitas } from './ListasCitas';

vi.mock('../../data', () => ({
  repo: {
    listMyAppointments: vi.fn(),
    getMyAutoApproval: vi.fn(async () => ({ on: false, reply: null })),
    setMyAutoApproval: vi.fn(),
  },
}));

const base = {
  patient_id: 'p1', professional_id: 'me', kind: 'psicologia', mode: 'online', scheduled_at: null,
  cancelled_by: null, created_at: '2026-12-01T10:00:00Z', updated_at: '2026-12-01T10:00:00Z',
  other_avatar_url: null, my_role: 'profesional', last_message_at: null, unread: 0,
} as const;

function cita(over: Partial<AppointmentSummary>): AppointmentSummary {
  return { ...base, id: 'c1', other_name: 'Ana Pérez', preferred_date: '2099-01-10', slot: 'manana', status: 'pendiente', ...over } as AppointmentSummary;
}

const AHORA = Date.parse('2026-12-04T15:00:00Z');

describe('separarCitas', () => {
  it('pone las pendientes en solicitudes, las aprobadas futuras en próximas y el resto en historial', () => {
    const citas = [
      cita({ id: 'a', status: 'pendiente' }),
      cita({ id: 'b', status: 'aprobada', preferred_date: '2026-12-10', scheduled_at: '2026-12-10T14:00:00Z' }),
      cita({ id: 'c', status: 'aprobada', preferred_date: '2026-11-01', scheduled_at: '2026-11-01T14:00:00Z' }),
      cita({ id: 'd', status: 'rechazada' }),
      cita({ id: 'e', status: 'cancelada' }),
    ];
    const r = separarCitas(citas, AHORA);
    expect(r.solicitudes.map((c) => c.id)).toEqual(['a']);
    expect(r.proximas.map((c) => c.id)).toEqual(['b']);
    expect(r.historial.map((c) => c.id).sort()).toEqual(['c', 'd', 'e']);
  });
});

describe('separarCitas sin updated_at (forma real de list_my_appointments)', () => {
  it('ordena el historial por la última actividad, lo más reciente primero, sin romperse', () => {
    // La RPC real no devuelve updated_at ni created_at: así fallaba /psico con 2+ citas en el historial.
    const real = (over: Partial<AppointmentSummary>) => {
      const c = cita(over) as Partial<AppointmentSummary>;
      delete c.updated_at;
      delete c.created_at;
      return c as AppointmentSummary;
    };
    const citas = [
      real({ id: 'viejo', status: 'rechazada', preferred_date: '2026-11-01' }),
      real({ id: 'chat', status: 'cancelada', preferred_date: '2026-11-02', last_message_at: '2026-12-03T10:00:00Z' }),
      real({ id: 'hora', status: 'aprobada', preferred_date: '2026-11-20', scheduled_at: '2026-11-20T14:00:00Z' }),
    ];
    const r = separarCitas(citas, AHORA);
    expect(r.historial.map((c) => c.id)).toEqual(['chat', 'hora', 'viejo']);
  });
});

describe('CitasPanel', () => {
  beforeEach(() => {
    vi.mocked(repo.listMyAppointments).mockReset();
  });

  it('muestra cargando y luego las listas con sus vacíos', async () => {
    vi.mocked(repo.listMyAppointments).mockResolvedValue([]);
    render(<MemoryRouter><CitasPanel /></MemoryRouter>);
    expect(screen.getByText('Cargando tus citas…')).toBeInTheDocument();
    expect(await screen.findByText('No tienes solicitudes pendientes por ahora.')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Pendientes (0)' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(screen.getByRole('tab', { name: 'Próximas (0)' }));
    expect(screen.getByText('Aún no tienes citas aprobadas para los próximos días.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Pasadas (0)' }));
    expect(screen.getByText('Todavía no hay citas en el historial.')).toBeInTheDocument();
    expect(screen.queryByText('No tienes solicitudes pendientes por ahora.')).not.toBeInTheDocument();
  });

  it('muestra una cita pendiente con su enlace al chat', async () => {
    vi.mocked(repo.listMyAppointments).mockResolvedValue([cita({ id: 'xyz', other_name: 'Luis Vera' })]);
    render(<MemoryRouter><CitasPanel /></MemoryRouter>);
    expect(await screen.findByText('Luis Vera')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir chat' })).toHaveAttribute('href', '/citas/xyz');
  });

  it('muestra el error con Reintentar y vuelve a cargar', async () => {
    vi.mocked(repo.listMyAppointments)
      .mockRejectedValueOnce(new Error('falla'))
      .mockResolvedValueOnce([]);
    const user = userEvent.setup();
    render(<MemoryRouter><CitasPanel /></MemoryRouter>);
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal. Inténtalo de nuevo.');
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(screen.getByText('No tienes solicitudes pendientes por ahora.')).toBeInTheDocument());
  });
});
