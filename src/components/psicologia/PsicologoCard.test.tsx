import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import type { Psychologist } from '../../data';
import { PSICOLOGOS_DEMO } from '../../data/psicologos';
import PsicologoCard from './PsicologoCard';
import { vistaDemo, vistaReal } from './vistas';

const real: Psychologist = {
  id: 'psi-1',
  full_name: 'Valeria Mendoza',
  avatar_url: null,
  specialty: 'Ansiedad y estrés',
  years_experience: 9,
  bio: 'Acompaño procesos de ansiedad.',
  appointments_done: 12,
};

function renderCard(props: Partial<Parameters<typeof PsicologoCard>[0]> & { vista: Parameters<typeof PsicologoCard>[0]['vista'] }) {
  return render(
    <MemoryRouter>
      <PsicologoCard acceso="suscrito" {...props} />
    </MemoryRouter>,
  );
}

describe('PsicologoCard (psicólogo real)', () => {
  it('muestra nombre, especialidad, biografía y cifras, sin WhatsApp', () => {
    const { container } = renderCard({ vista: vistaReal(real), acceso: 'suscrito' });
    expect(screen.getByRole('article', { name: 'Valeria Mendoza' })).toBeInTheDocument();
    expect(screen.getByText('Ansiedad y estrés')).toBeInTheDocument();
    expect(screen.getByText('Acompaño procesos de ansiedad.')).toBeInTheDocument();
    expect(screen.getByText('Años de exp.')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(container.querySelector('a[href*="wa.me"]')).toBeNull();
  });

  it('sin suscripción vigente: enlace «Suscribirme» a Mis pagos', () => {
    renderCard({ vista: vistaReal(real), acceso: 'sin-suscripcion' });
    expect(screen.getByRole('link', { name: /Suscribirme/ })).toHaveAttribute('href', '/mi-plan/suscripcion');
    expect(screen.queryByRole('button', { name: 'Agendar cita' })).not.toBeInTheDocument();
  });

  it('visitante: enlace «Crear mi cuenta» al registro de paciente', () => {
    renderCard({ vista: vistaReal(real), acceso: 'visitante' });
    expect(screen.getByRole('link', { name: /Crear mi cuenta/ })).toHaveAttribute('href', '/registro?tipo=paciente');
  });

  it('paciente con suscripción vigente: «Agendar cita» llama onAgendar', async () => {
    const onAgendar = vi.fn();
    const user = userEvent.setup();
    renderCard({ vista: vistaReal(real), acceso: 'suscrito', onAgendar });
    await user.click(screen.getByRole('button', { name: 'Agendar cita' }));
    expect(onAgendar).toHaveBeenCalledTimes(1);
  });

  it('nutricionista o psicólogo: tarjeta informativa, sin botón ni texto de paciente', () => {
    renderCard({ vista: vistaReal(real), acceso: 'sin-acceso' });
    expect(screen.queryByText('Disponible para pacientes suscritos')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Suscr/ })).not.toBeInTheDocument();
  });

  it('mientras carga la sesión no muestra botón de acción', () => {
    renderCard({ vista: vistaReal(real), acceso: null });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('«Tu psicólogo» aparece solo en el preferido', () => {
    const { unmount } = renderCard({ vista: vistaReal(real), acceso: 'suscrito', preferido: true });
    expect(screen.getByText('Tu psicólogo')).toBeInTheDocument();
    unmount();
    renderCard({ vista: vistaReal(real), acceso: 'suscrito', preferido: false });
    expect(screen.queryByText('Tu psicólogo')).not.toBeInTheDocument();
  });
});

describe('PsicologoCard (perfil de demostración)', () => {
  const demo = vistaDemo(PSICOLOGOS_DEMO[0]);

  it('nunca agenda: «Pronto disponible» deshabilitado, aunque haya sesión suscrita', () => {
    renderCard({ vista: demo, acceso: 'suscrito' });
    const boton = screen.getByRole('button', { name: 'Pronto disponible' });
    expect(boton).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Agendar cita' })).not.toBeInTheDocument();
  });

  it('no muestra «Tu psicólogo» ni WhatsApp', () => {
    const { container } = renderCard({ vista: demo, acceso: 'visitante', preferido: true });
    expect(screen.queryByText('Tu psicólogo')).not.toBeInTheDocument();
    expect(container.querySelector('a[href*="wa.me"]')).toBeNull();
  });
});
