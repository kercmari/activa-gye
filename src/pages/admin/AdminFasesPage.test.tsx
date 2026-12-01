import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import AdminFasesPage from './AdminFasesPage';

const h = vi.hoisted(() => ({
  dueña: true,
  repo: {
    getSettings: vi.fn(),
    adminSaveSettings: vi.fn(),
    adminPlacesCompleteness: vi.fn(),
  },
  reload: vi.fn(async () => {}),
}));

vi.mock('../../data', () => ({ repo: h.repo }));
vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { id: 'yo', email: 'yo@activagye.test' }, profile: { role: 'admin', manages_phases: h.dueña } },
    loading: false,
    refresh: async () => {},
  }),
}));
vi.mock('../../auth/SettingsContext', () => ({
  usePhase: (n: number) => n === 1,
  useSettings: () => ({
    settings: { phase1: true, phase2: false, phase3: false, patient_limit: 5, patients_count: 2 },
    loading: false,
    reload: h.reload,
  }),
}));

const AJUSTES = { phase1: true, phase2: false, phase3: false, patient_limit: 5, patients_count: 2 };

beforeEach(() => {
  vi.clearAllMocks();
  h.dueña = true;
  h.repo.getSettings.mockResolvedValue(AJUSTES);
  h.repo.adminSaveSettings.mockImplementation(async (input: object) => ({ ...AJUSTES, ...input }));
  h.repo.adminPlacesCompleteness.mockResolvedValue(COMPLETO);
});

const COMPLETO = { total: 300, with_price: 300, with_hours: 300, with_services: 300, verified: 0 };
const INCOMPLETO = { total: 300, with_price: 120, with_hours: 250, with_services: 300, verified: 4 };

function renderPage() {
  return render(
    <MemoryRouter>
      <AdminFasesPage />
    </MemoryRouter>,
  );
}

describe('AdminFasesPage', () => {
  it('la casilla de fase 3 nombra psicología y los 300 lugares', async () => {
    renderPage();

    expect(
      await screen.findByText(
        'Psicología (video y psicólogos con contacto por WhatsApp), datos de los 300 lugares, registro sin cupo, reseñas, reporte PDF y correos.',
      ),
    ).toBeInTheDocument();
  });

  it('check de fase 3 completo: 300/300 en verde y el resto informativo', async () => {
    renderPage();

    expect(await screen.findByText('Antes de encender la fase 3')).toBeInTheDocument();
    expect(await screen.findByText('Lugares con precio 300/300')).toBeInTheDocument();
    expect(screen.getByText('Lugares con horario 300/300')).toBeInTheDocument();
    expect(screen.getByText('Lugares con servicios 300/300')).toBeInTheDocument();
    expect(screen.getByText('Verificados por la administración 0/300')).toBeInTheDocument();
    expect(screen.getByText('Psicología: 6 perfiles de demostración · contacto por WhatsApp')).toBeInTheDocument();
    expect(screen.getAllByText('(completo)')).toHaveLength(3);
    expect(screen.queryByText('(pendiente)')).not.toBeInTheDocument();
  });

  it('check de fase 3 incompleto: marca en naranja lo que falta', async () => {
    h.repo.adminPlacesCompleteness.mockResolvedValue(INCOMPLETO);
    renderPage();

    expect(await screen.findByText('Lugares con precio 120/300')).toBeInTheDocument();
    expect(screen.getByText('Lugares con horario 250/300')).toBeInTheDocument();
    expect(screen.getByText('Lugares con servicios 300/300')).toBeInTheDocument();
    expect(screen.getByText('Verificados por la administración 4/300')).toBeInTheDocument();
    expect(screen.getAllByText('(pendiente)')).toHaveLength(2);
    expect(screen.getAllByText('(completo)')).toHaveLength(1);
  });

  it('check de fase 3 vacío: sin lugares publicados lo dice', async () => {
    h.repo.adminPlacesCompleteness.mockResolvedValue({ total: 0, with_price: 0, with_hours: 0, with_services: 0, verified: 0 });
    renderPage();

    expect(await screen.findByText('Todavía no hay lugares publicados.')).toBeInTheDocument();
  });

  it('check de fase 3 con error: muestra Reintentar y vuelve a cargar', async () => {
    h.repo.adminPlacesCompleteness.mockRejectedValueOnce(new Error('sin red'));
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Fase 2 · Nutricionista');
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal. Inténtalo de nuevo.');
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Lugares con precio 300/300')).toBeInTheDocument();
  });

  it('muestra las 3 fases con su estado', async () => {
    renderPage();

    expect(await screen.findByText('Fase 1 · Ingreso y ficha del paciente')).toBeInTheDocument();
    expect(screen.getByText('Fase 2 · Nutricionista')).toBeInTheDocument();
    expect(screen.getByText('Fase 3 · Para todos')).toBeInTheDocument();
    expect(screen.getByLabelText('Fase 1 · Ingreso y ficha del paciente')).toBeChecked();
    expect(screen.getByLabelText('Fase 2 · Nutricionista')).not.toBeChecked();
    expect(screen.getByLabelText('Fase 3 · Para todos')).not.toBeChecked();
    expect(screen.getByText('Pacientes registrados: 2')).toBeInTheDocument();
    expect(screen.getByLabelText('Cupo de pacientes (mientras la fase 3 está apagada)')).toHaveValue(5);
  });

  it('guardar llama adminSaveSettings con los valores marcados', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Fase 2 · Nutricionista');
    await user.click(screen.getByLabelText('Fase 2 · Nutricionista'));
    const cupo = screen.getByLabelText('Cupo de pacientes (mientras la fase 3 está apagada)');
    await user.clear(cupo);
    await user.type(cupo, '40');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() =>
      expect(h.repo.adminSaveSettings).toHaveBeenCalledWith({
        phase1: true,
        phase2: true,
        phase3: false,
        patient_limit: 40,
      }),
    );
    expect(await screen.findByText('Cambios guardados')).toBeInTheDocument();
    expect(h.reload).toHaveBeenCalled();
  });

  it('avisa si se apaga la fase 1', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Fase 1 · Ingreso y ficha del paciente');
    await user.click(screen.getByLabelText('Fase 1 · Ingreso y ficha del paciente'));
    expect(screen.getByText('Si apagas la fase 1, los pacientes no podrán guardar su ficha.')).toBeInTheDocument();
  });

  it('muestra error con Reintentar si no carga', async () => {
    h.repo.getSettings.mockRejectedValueOnce(new Error('sin red'));
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal. Inténtalo de nuevo.');
    h.repo.getSettings.mockResolvedValueOnce(AJUSTES);
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Fase 2 · Nutricionista')).toBeInTheDocument();
  });
});

describe('AdminFasesPage sin manages_phases', () => {
  it('muestra «No tienes acceso» con salida al resumen y no pide los ajustes', () => {
    h.dueña = false;
    render(
      <MemoryRouter>
        <AdminFasesPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('No tienes acceso')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al resumen' })).toHaveAttribute('href', '/admin');
    expect(h.repo.getSettings).not.toHaveBeenCalled();
  });
});
