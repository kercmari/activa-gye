import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { usePhase } from '../auth/SettingsContext';
import { CargaFases } from '../auth/cargaFases';
import PhaseGate from './PhaseGate';

vi.mock('../auth/SettingsContext', () => ({ usePhase: vi.fn() }));

function renderGate(cargando: boolean) {
  render(
    <MemoryRouter>
      <CargaFases.Provider value={cargando}>
        <PhaseGate phase={2} title="Solicitudes"><p>Contenido</p></PhaseGate>
      </CargaFases.Provider>
    </MemoryRouter>,
  );
}

describe('PhaseGate', () => {
  it('mientras cargan las fases muestra «Cargando…», no «Próximamente»', () => {
    vi.mocked(usePhase).mockReturnValue(false);
    renderGate(true);
    expect(screen.getByText('Cargando…')).toBeInTheDocument();
    expect(screen.queryByText('Próximamente')).not.toBeInTheDocument();
  });

  it('ya cargadas y con la fase apagada muestra «Próximamente»', () => {
    vi.mocked(usePhase).mockReturnValue(false);
    renderGate(false);
    expect(screen.getByText('Próximamente')).toBeInTheDocument();
  });

  it('con la fase encendida muestra el contenido', () => {
    vi.mocked(usePhase).mockReturnValue(true);
    renderGate(true);
    expect(screen.getByText('Contenido')).toBeInTheDocument();
  });
});
