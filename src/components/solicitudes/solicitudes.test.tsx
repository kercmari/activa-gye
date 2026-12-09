import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import type { CareMessage, MyThread } from '../../data';
import ChatSolicitud from './ChatSolicitud';
import ListaHilos from './ListaHilos';
import PanelRespuesta from './PanelRespuesta';
import { estadoHilo, horaRelativa, quienEscribe, rolProfesional, tipoHilo } from './etiquetas';

const MENSAJE = (extra: Partial<CareMessage>): CareMessage => ({
  id: 'm1', care_request_id: 'c1', sender_id: 'pac', sender_name: 'Lucía Mora', sender_role: 'usuario',
  body: 'Quiero bajar de peso', event: 'solicitud', is_auto: false, created_at: '2026-12-05T15:00:00Z', ...extra,
});

describe('etiquetas', () => {
  it('nombra el tipo de cada hilo', () => {
    const base = { id: 'x', professional_name: 'Ana', last_message: null, last_at: '2026-12-05T15:00:00Z', link: '/x' };
    expect(tipoHilo({ ...base, type: 'solicitud', professional_role: 'nutricionista', status: 'abierta' } as MyThread)).toBe('Nutricionista');
    expect(tipoHilo({ ...base, type: 'cita', professional_role: 'psicologo', status: 'aprobada' } as MyThread)).toBe('Cita con psicólogo');
    expect(tipoHilo({ ...base, type: 'cita', professional_role: 'nutricionista', status: 'aprobada' } as MyThread)).toBe('Cita con nutricionista');
  });

  it('da el estado de solicitud y de cita', () => {
    const base = { id: 'x', professional_name: 'Ana', last_message: null, last_at: '2026-12-05T15:00:00Z', link: '/x', professional_role: 'nutricionista' as const };
    expect(estadoHilo({ ...base, type: 'solicitud', status: 'abierta' }).label).toBe('Esperando respuesta');
    expect(estadoHilo({ ...base, type: 'solicitud', status: 'cancelada' }).label).toBe('Cerrada');
    expect(estadoHilo({ ...base, type: 'cita', status: 'pendiente' }).label).toBe('Pendiente');
  });

  it('el admin sale como «Administración VITGO»', () => {
    expect(quienEscribe(MENSAJE({ sender_role: 'admin', sender_name: 'Sofía' }))).toBe('Administración VITGO');
    expect(quienEscribe(MENSAJE({ sender_role: 'nutricionista', sender_name: 'Mario' }))).toBe('Mario · Nutricionista');
  });
});

describe('ListaHilos', () => {
  it('muestra profesional, tipo, estado, último mensaje y enlace al chat', () => {
    const hilos: MyThread[] = [
      { type: 'solicitud', id: 'c1', professional_name: 'Mario Vera', professional_role: 'nutricionista', status: 'abierta', last_message: 'Gracias por escribir', last_at: '2026-12-05T15:00:00Z', link: '/solicitudes/c1' },
    ];
    render(<MemoryRouter><ListaHilos hilos={hilos} /></MemoryRouter>);
    const enlace = screen.getByRole('link', { name: 'Abrir chat con Mario Vera' });
    expect(enlace).toHaveAttribute('href', '/solicitudes/c1');
    expect(within(enlace).getByText('Esperando respuesta')).toBeInTheDocument();
    expect(within(enlace).getByText('Nutricionista')).toBeInTheDocument();
    expect(within(enlace).getByText('Gracias por escribir')).toBeInTheDocument();
  });

  it('cada hilo es una fila dentro de una sola lista con divisores', () => {
    const hilos: MyThread[] = [
      { type: 'solicitud', id: 'c1', professional_name: 'Mario Vera', professional_role: 'nutricionista', status: 'abierta', last_message: null, last_at: '2026-12-05T15:00:00Z', link: '/solicitudes/c1' },
      { type: 'cita', id: 'a1', professional_name: 'Ana Ruiz', professional_role: 'psicologo', status: 'aprobada', last_message: 'Nos vemos', last_at: '2026-12-04T15:00:00Z', link: '/citas/a1' },
    ];
    render(<MemoryRouter><ListaHilos hilos={hilos} /></MemoryRouter>);
    const lista = screen.getByRole('list', { name: 'Tus solicitudes' });
    expect(lista.className).toContain('divide-y');
    expect(within(lista).getAllByRole('listitem')).toHaveLength(2);
    expect(within(screen.getByRole('link', { name: 'Abrir chat con Ana Ruiz' })).getByText('Psicólogo')).toBeInTheDocument();
    expect(screen.getByText('Sin mensajes todavía')).toBeInTheDocument();
  });

  it('la hora relativa: hoy la hora, ayer «Ayer», antes la fecha corta', () => {
    const ahora = new Date(2026, 11, 8, 12, 0);
    expect(horaRelativa(new Date(2026, 11, 8, 9, 0).toISOString(), ahora)).toMatch(/9:00/);
    expect(horaRelativa(new Date(2026, 11, 7, 18, 30).toISOString(), ahora)).toBe('Ayer');
    expect(horaRelativa(new Date(2026, 11, 5, 18, 30).toISOString(), ahora)).toMatch(/5/);
  });

  it('el rol del profesional sale como Nutricionista o Psicólogo', () => {
    expect(rolProfesional({ professional_role: 'psicologo' } as MyThread)).toBe('Psicólogo');
    expect(rolProfesional({ professional_role: 'nutricionista' } as MyThread)).toBe('Nutricionista');
  });
});

describe('ChatSolicitud', () => {
  const base = { miId: 'pac', cerrada: false, puedeEscribir: true, onEnviar: vi.fn(async () => {}) };

  it('muestra las burbujas con nombre, rol y etiqueta de evento; el admin sale como Administración VITGO', () => {
    render(
      <ChatSolicitud
        {...base}
        mensajes={[
          MENSAJE({ id: 'a', body: 'Hola, soy Lucía', event: 'solicitud' }),
          MENSAJE({ id: 'b', sender_id: 'adm', sender_role: 'admin', sender_name: 'Sofía', body: 'Te respondemos', event: null }),
        ]}
      />,
    );
    expect(screen.getByText('Solicitud enviada')).toBeInTheDocument();
    expect(screen.getByText('Administración VITGO')).toBeInTheDocument();
    expect(screen.queryByText(/Sofía/)).not.toBeInTheDocument();
  });

  it('un mensaje automático lleva la etiqueta «Respuesta automática»', () => {
    render(
      <ChatSolicitud
        {...base}
        mensajes={[
          MENSAJE({ id: 'a', body: 'Quiero bajar de peso' }),
          MENSAJE({ id: 'b', sender_id: 'nut', sender_role: 'nutricionista', sender_name: 'Mario', body: 'Con gusto te acompaño', event: 'aceptada', is_auto: true }),
          MENSAJE({ id: 'c', sender_id: 'nut', sender_role: 'nutricionista', sender_name: 'Mario', body: 'Te escribo luego', event: null, is_auto: false }),
        ]}
      />,
    );
    expect(screen.getAllByText('Respuesta automática')).toHaveLength(1);
    expect(screen.getByText('Con gusto te acompaño')).toBeInTheDocument();
  });

  it('cerrada: no hay formulario y dice que la conversación está cerrada', () => {
    render(<ChatSolicitud {...base} cerrada mensajes={[]} />);
    expect(screen.getByText('Esta conversación está cerrada.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Enviar' })).not.toBeInTheDocument();
  });

  it('sin permiso para escribir: explica por qué no puede escribir', () => {
    render(<ChatSolicitud {...base} puedeEscribir={false} mensajes={[]} />);
    expect(screen.getByText('Por ahora no puedes escribir en esta conversación.')).toBeInTheDocument();
  });

  it('no envía mensajes vacíos y envía el texto recortado', async () => {
    const onEnviar = vi.fn(async () => {});
    render(<ChatSolicitud {...base} onEnviar={onEnviar} mensajes={[]} />);
    const campo = screen.getByLabelText('Escribe un mensaje');
    await userEvent.type(campo, '   ');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(onEnviar).not.toHaveBeenCalled();
    expect(screen.getByText('Escribe un mensaje de 1 a 1000 caracteres.')).toBeInTheDocument();
    await userEvent.clear(campo);
    await userEvent.type(campo, '  Gracias  ');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(onEnviar).toHaveBeenCalledWith('Gracias');
  });
});

describe('PanelRespuesta', () => {
  it('pide un mensaje de 3 a 1000 caracteres antes de aceptar o rechazar', async () => {
    const onResponder = vi.fn(async () => {});
    render(<PanelRespuesta onResponder={onResponder} />);
    await userEvent.type(screen.getByLabelText('Tu mensaje para el paciente'), 'ok');
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar' }));
    expect(onResponder).not.toHaveBeenCalled();
    expect(screen.getByText('Escribe un mensaje de 3 a 1000 caracteres.')).toBeInTheDocument();
  });

  it('acepta o rechaza con el mensaje', async () => {
    const onResponder = vi.fn(async () => {});
    render(<PanelRespuesta onResponder={onResponder} />);
    await userEvent.type(screen.getByLabelText('Tu mensaje para el paciente'), 'Con gusto te acompaño');
    await userEvent.click(screen.getByRole('button', { name: 'Rechazar' }));
    expect(onResponder).toHaveBeenLastCalledWith(false, 'Con gusto te acompaño');
    // Tras responder el campo se limpia: hay que escribir otra vez para aceptar.
    await userEvent.type(screen.getByLabelText('Tu mensaje para el paciente'), 'Te acompaño desde hoy');
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar' }));
    expect(onResponder).toHaveBeenLastCalledWith(true, 'Te acompaño desde hoy');
  });

  it('muestra el error del servidor sin perder el texto', async () => {
    const onResponder = vi.fn(async () => { throw new Error('No se pudo responder'); });
    render(<PanelRespuesta onResponder={onResponder} />);
    await userEvent.type(screen.getByLabelText('Tu mensaje para el paciente'), 'Con gusto te acompaño');
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar' }));
    expect(await screen.findByText('Algo salió mal. Inténtalo de nuevo.')).toBeInTheDocument();
    expect(screen.getByLabelText('Tu mensaje para el paciente')).toHaveValue('Con gusto te acompaño');
  });
});
