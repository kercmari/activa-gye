import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { useAuth } from '../../auth/AuthContext';
import { usePhase } from '../../auth/SettingsContext';
import { repo } from '../../data';
import { Header } from './Header';

vi.mock('../../auth/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../../auth/SettingsContext', () => ({
  usePhase: vi.fn(),
}));

vi.mock('../../data', () => ({
  repo: {
    avatarUrl: vi.fn(async () => 'https://fotos.test/lucia.jpg'),
    signOut: vi.fn(),
    pendingAppointmentsCount: vi.fn(async () => 0),
    listNotifications: vi.fn(async () => []),
  },
}));

vi.mock('../NotificationBell', async () => {
  const { createElement } = await import('react');
  return { default: () => createElement('span', { 'data-testid': 'campana' }, 'campana') };
});

const sessionFor = (role: 'usuario' | 'nutricionista' | 'admin' | 'psicologo') => ({
  user: { id: '1', email: 'x@correo.com' },
  profile: {
    id: '1', full_name: 'Lucía Mora', birth_date: null, sex: null, phone: null, sector_id: null,
    goal: null, activity_level: null, role, created_at: '', updated_at: '',
  },
});

function renderHeader() {
  return render(
    <MemoryRouter>
      <Header />
    </MemoryRouter>,
  );
}

describe('Header', () => {
  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue({ session: null, loading: false, refresh: async () => {} });
    vi.mocked(usePhase).mockReturnValue(true);
  });

  it('con fase 2 apagada no muestra Mi panel, Notificaciones ni la campana', () => {
    vi.mocked(usePhase).mockReturnValue(false);
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('admin') as never, loading: false, refresh: async () => {} });
    renderHeader();
    expect(screen.queryByText('Mi panel')).not.toBeInTheDocument();
    expect(screen.queryByText('Notificaciones')).not.toBeInTheDocument();
    expect(screen.queryByTestId('campana')).not.toBeInTheDocument();
    expect(screen.queryByText('Panel nutricionista')).not.toBeInTheDocument();
    expect(screen.queryByText('Mi plan')).not.toBeInTheDocument();
  });

  it('el paciente ve sus destinos en la barra superior: Hoy, Agenda, Mensajes, Perfil y Explorar', () => {
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('usuario') as never, loading: false, refresh: async () => {} });
    renderHeader();
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    const enlaces = within(nav).getAllByRole('link');
    expect(enlaces.map((a) => a.textContent)).toEqual(['Hoy', 'Agenda', 'Mensajes', 'Perfil', 'Explorar']);
    expect(enlaces.map((a) => a.getAttribute('href'))).toEqual(['/mi-plan/hoy', '/mi-plan/agenda', '/solicitudes', '/perfil', '/deportes']);
    expect(within(nav).queryByText('Conócenos')).not.toBeInTheDocument();
  });

  it('con fase 2 encendida muestra Notificaciones y la campana, y ya no «Mi panel» ni «Mi plan» en el menú', () => {
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('usuario') as never, loading: false, refresh: async () => {} });
    renderHeader();
    const menu = screen.getByRole('menu', { hidden: true });
    expect(within(menu).getByText('Notificaciones')).toBeInTheDocument();
    expect(within(menu).queryByText('Mi panel')).not.toBeInTheDocument();
    expect(within(menu).queryByText('Mi plan')).not.toBeInTheDocument();
    expect(document.querySelector('a[href="/mi-panel"]')).not.toBeInTheDocument();
    expect(screen.getByTestId('campana')).toBeInTheDocument();
  });

  it('el menú del avatar: Mi perfil, Notificaciones, Mi suscripción (nutricionista) y Salir; Panel nutricionista solo para la administración', () => {
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('nutricionista') as never, loading: false, refresh: async () => {} });
    const { unmount } = renderHeader();
    const menu = screen.getByRole('menu', { hidden: true });
    expect(within(menu).getAllByRole('link', { hidden: true }).map((a) => a.textContent)).toEqual(['Mi perfil', 'Configuración', 'Notificaciones', 'Mi suscripción']);
    expect(within(menu).getByRole('button', { name: 'Salir', hidden: true })).toBeInTheDocument();
    unmount();

    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('admin') as never, loading: false, refresh: async () => {} });
    renderHeader();
    const menuAdmin = screen.getByRole('menu', { hidden: true });
    expect(within(menuAdmin).getAllByRole('link', { hidden: true }).map((a) => a.textContent)).toEqual(['Mi perfil', 'Configuración', 'Notificaciones', 'Panel nutricionista']);
  });

  it('Configuración va en el menú del avatar, junto a Mi perfil, para nutricionista, psicólogo y admin; el paciente no la tiene', () => {
    for (const role of ['psicologo', 'admin'] as const) {
      vi.mocked(useAuth).mockReturnValue({ session: sessionFor(role) as never, loading: false, refresh: async () => {} });
      const { unmount } = renderHeader();
      const enlace = within(screen.getByRole('menu', { hidden: true })).getByRole('link', { name: 'Configuración', hidden: true });
      expect(enlace).toHaveAttribute('href', '/configuracion');
      unmount();
    }
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('usuario') as never, loading: false, refresh: async () => {} });
    renderHeader();
    expect(document.querySelector('a[href="/configuracion"]')).not.toBeInTheDocument();
  });

  it('el paciente tiene «Mis profesionales» en el menú del avatar, enlazado a /profesionales', () => {
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('usuario') as never, loading: false, refresh: async () => {} });
    renderHeader();
    const menu = screen.getByRole('menu', { hidden: true });
    expect(within(menu).getByRole('link', { name: 'Mis profesionales', hidden: true })).toHaveAttribute('href', '/profesionales');
  });

  it('con fase 2 apagada el paciente no ve «Mis profesionales» en el menú; el nutricionista tampoco', () => {
    vi.mocked(usePhase).mockReturnValue(false);
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('usuario') as never, loading: false, refresh: async () => {} });
    const a = renderHeader();
    expect(screen.queryByRole('link', { name: 'Mis profesionales', hidden: true })).not.toBeInTheDocument();
    a.unmount();
    vi.mocked(usePhase).mockReturnValue(true);
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('nutricionista') as never, loading: false, refresh: async () => {} });
    renderHeader();
    expect(screen.queryByRole('link', { name: 'Mis profesionales', hidden: true })).not.toBeInTheDocument();
  });

  it('barra superior por rol: nutricionista, psicólogo y administración', () => {
    const textos = () => within(screen.getByRole('navigation', { name: 'Principal' })).getAllByRole('link').map((a) => a.textContent);
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('nutricionista') as never, loading: false, refresh: async () => {} });
    const a = renderHeader();
    expect(textos()).toEqual(['Inicio', 'Solicitudes', 'Pacientes', 'Citas', 'Perfil', 'Explorar']);
    a.unmount();
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('psicologo') as never, loading: false, refresh: async () => {} });
    const b = renderHeader();
    expect(textos()).toEqual(['Citas', 'Perfil', 'Explorar']);
    b.unmount();
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('admin') as never, loading: false, refresh: async () => {} });
    renderHeader();
    expect(textos()).toEqual(['Administración', 'Solicitudes', 'Usuarios', 'Explorar']);
  });

  it('celular: barra inferior «Navegación de la cuenta» con los destinos; no aparece en Mi plan ni sin sesión', () => {
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('usuario') as never, loading: false, refresh: async () => {} });
    const a = render(<MemoryRouter initialEntries={['/perfil']}><Header /></MemoryRouter>);
    const barra = screen.getByRole('navigation', { name: 'Navegación de la cuenta' });
    expect(within(barra).getAllByRole('link').map((l) => l.textContent)).toEqual(['Hoy', 'Agenda', 'Mensajes', 'Perfil']);
    expect(within(barra).getByRole('link', { name: 'Perfil' })).toHaveClass('text-brand-orange');
    a.unmount();
    const b = render(<MemoryRouter initialEntries={['/mi-plan/hoy']}><Header /></MemoryRouter>);
    expect(screen.queryByRole('navigation', { name: 'Navegación de la cuenta' })).not.toBeInTheDocument();
    b.unmount();
    vi.mocked(useAuth).mockReturnValue({ session: null, loading: false, refresh: async () => {} });
    renderHeader();
    expect(screen.queryByRole('navigation', { name: 'Navegación de la cuenta' })).not.toBeInTheDocument();
  });

  it('el psicólogo con la fase 3 apagada no tiene barra inferior (un solo destino)', () => {
    vi.mocked(usePhase).mockImplementation((n) => n !== 3);
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('psicologo') as never, loading: false, refresh: async () => {} });
    renderHeader();
    expect(screen.queryByRole('navigation', { name: 'Navegación de la cuenta' })).not.toBeInTheDocument();
  });

  it('el logo se ve completo: el texto no se corta', () => {
    renderHeader();
    const texto = screen.getByText('GO', { exact: true }).parentElement;
    expect(texto?.className).toContain('whitespace-nowrap');
    expect(texto?.className).not.toContain('truncate');
  });

  it('muestra Ingresar sin sesión', () => {
    renderHeader();
    expect(screen.getByRole('link', { name: /Ingresar/ })).toHaveAttribute('href', '/ingresar');
  });

  it('menú de escritorio: Inicio, Deportes, Conócenos y Contacto, sin Nutricionista ni Buscar lugares', () => {
    vi.mocked(usePhase).mockReturnValue(false);
    renderHeader();
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    const enlaces = within(nav).getAllByRole('link');
    expect(enlaces.map((a) => a.textContent)).toEqual(['Inicio', 'Deportes', 'Conócenos', 'Contacto']);
    expect(enlaces.map((a) => a.getAttribute('href'))).toEqual(['/', '/deportes', '/conocenos', '/contacto']);
    expect(screen.queryByText('Nutricionista')).not.toBeInTheDocument();
    expect(screen.queryByText('Buscar lugares')).not.toBeInTheDocument();
  });

  it('menú móvil: mismos enlaces que el de escritorio', async () => {
    const user = userEvent.setup();
    renderHeader();
    await user.click(screen.getByRole('button', { name: 'Abrir menú' }));
    const nav = screen.getByRole('navigation', { name: 'Menú móvil' });
    expect(within(nav).getAllByRole('link').map((a) => a.textContent)).toEqual(['Inicio', 'Deportes', 'Conócenos', 'Contacto']);
    expect(within(nav).queryByText('Nutricionista')).not.toBeInTheDocument();
  });

  it('el menú móvil abre y cierra', async () => {
    const user = userEvent.setup();
    renderHeader();
    const boton = screen.getByRole('button', { name: 'Abrir menú' });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('navigation', { name: 'Menú móvil' })).not.toBeInTheDocument();

    await user.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('navigation', { name: 'Menú móvil' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('navigation', { name: 'Menú móvil' })).not.toBeInTheDocument();
  });
});

describe('Header · foto de cuenta', () => {
  it('muestra la foto del perfil en el círculo de cuenta si hay avatar_path', async () => {
    const session = sessionFor('usuario') as never as { profile: Record<string, unknown> };
    session.profile.avatar_path = 'u1/avatar.jpg';
    vi.mocked(usePhase).mockReturnValue(false);
    vi.mocked(useAuth).mockReturnValue({ session: session as never, loading: false, refresh: async () => {} });
    renderHeader();
    const boton = screen.getByRole('button', { name: 'Menú de cuenta de Lucía Mora' });
    await vi.waitFor(() => expect(boton.querySelector('img')).toHaveAttribute('src', 'https://fotos.test/lucia.jpg'));
  });

  it('sin foto muestra la inicial del nombre', async () => {
    vi.mocked(usePhase).mockReturnValue(false);
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('usuario') as never, loading: false, refresh: async () => {} });
    renderHeader();
    const boton = screen.getByRole('button', { name: 'Menú de cuenta de Lucía Mora' });
    expect(boton.querySelector('img')).toBeNull();
    expect(boton).toHaveTextContent('L');
  });
});

describe('Header: citas por rol', () => {
  beforeEach(() => {
    vi.mocked(usePhase).mockReturnValue(true);
    vi.mocked(repo.pendingAppointmentsCount).mockReset();
    vi.mocked(repo.pendingAppointmentsCount).mockResolvedValue(0);
  });

  it('el psicólogo ve Mis citas con el contador de pendientes', async () => {
    vi.mocked(repo.pendingAppointmentsCount).mockResolvedValue(3);
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('psicologo') as never, loading: false, refresh: async () => {} });
    renderHeader();
    const enlace = within(screen.getByRole('navigation', { name: 'Principal' })).getByRole('link', { name: /Citas/ });
    expect(enlace).toHaveAttribute('href', '/psico');
    expect(await within(enlace).findByLabelText('3 solicitudes pendientes')).toHaveTextContent('3');
  });

  it('el nutricionista ve Citas hacia /nutri/citas', async () => {
    vi.mocked(repo.pendingAppointmentsCount).mockResolvedValue(0);
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('nutricionista') as never, loading: false, refresh: async () => {} });
    renderHeader();
    expect(within(screen.getByRole('navigation', { name: 'Principal' })).getByRole('link', { name: 'Citas' })).toHaveAttribute('href', '/nutri/citas');
    await waitFor(() => expect(repo.pendingAppointmentsCount).toHaveBeenCalled());
    expect(screen.queryByLabelText(/solicitudes pendientes/)).not.toBeInTheDocument();
  });

  it('con la fase 3 apagada el psicólogo no ve Mis citas ni consulta el contador', () => {
    vi.mocked(usePhase).mockImplementation((n) => n !== 3);
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('psicologo') as never, loading: false, refresh: async () => {} });
    renderHeader();
    expect(screen.queryByRole('link', { name: /Citas/, hidden: true })).not.toBeInTheDocument();
    expect(repo.pendingAppointmentsCount).not.toHaveBeenCalled();
  });

  it('el paciente no ve enlaces de citas', () => {
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('usuario') as never, loading: false, refresh: async () => {} });
    renderHeader();
    expect(screen.queryByRole('link', { name: /Citas|Mis citas/, hidden: true })).not.toBeInTheDocument();
    expect(repo.pendingAppointmentsCount).not.toHaveBeenCalled();
  });
});

describe('Header: menú Solicitudes del paciente', () => {
  beforeEach(() => {
    vi.mocked(usePhase).mockReturnValue(true);
    vi.mocked(repo.listNotifications).mockResolvedValue([]);
  });

  it('el paciente con fase 2 ve Solicitudes hacia /solicitudes con los avisos sin leer de solicitud y cita', async () => {
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('usuario') as never, loading: false, refresh: async () => {} });
    vi.mocked(repo.listNotifications).mockResolvedValue([
      { id: 'a1', user_id: '1', kind: 'solicitud', title: 'x', body: null, link: null, read_at: null, created_at: '' },
      { id: 'a2', user_id: '1', kind: 'cita', title: 'x', body: null, link: null, read_at: null, created_at: '' },
      { id: 'a3', user_id: '1', kind: 'cita', title: 'x', body: null, link: null, read_at: '2026-12-05', created_at: '' },
      { id: 'a4', user_id: '1', kind: 'dia_nuevo', title: 'x', body: null, link: null, read_at: null, created_at: '' },
    ] as never);
    renderHeader();
    const enlace = document.querySelector('a[href="/solicitudes"]') as HTMLElement;
    expect(enlace).toBeInTheDocument();
    expect(await within(enlace).findByLabelText('2 avisos sin leer')).toHaveTextContent('2');
  });

  it('sin avisos no muestra número', async () => {
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('usuario') as never, loading: false, refresh: async () => {} });
    renderHeader();
    await waitFor(() => expect(repo.listNotifications).toHaveBeenCalled());
    expect(screen.queryByLabelText(/avisos sin leer/)).not.toBeInTheDocument();
  });

  it('con la fase 2 apagada no hay menú Solicitudes ni se consultan avisos', () => {
    vi.mocked(usePhase).mockReturnValue(false);
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('usuario') as never, loading: false, refresh: async () => {} });
    renderHeader();
    expect(screen.queryByText('Solicitudes')).not.toBeInTheDocument();
    expect(repo.listNotifications).not.toHaveBeenCalled();
  });

  it('el nutricionista ve «Solicitudes» hacia su bandeja, no la del paciente', () => {
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('nutricionista') as never, loading: false, refresh: async () => {} });
    renderHeader();
    expect(document.querySelector('a[href="/nutri/solicitudes"]')).toHaveTextContent('Solicitudes');
    expect(document.querySelector('a[href="/solicitudes"]')).not.toBeInTheDocument();
  });

  it('la administración ve «Solicitudes» hacia /admin/solicitudes', () => {
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('admin') as never, loading: false, refresh: async () => {} });
    renderHeader();
    expect(document.querySelector('a[href="/admin/solicitudes"]')).toHaveTextContent('Solicitudes');
    expect(document.querySelector('a[href="/solicitudes"]')).not.toBeInTheDocument();
  });

  it('con la fase 2 apagada el nutricionista no ve «Solicitudes»', () => {
    vi.mocked(usePhase).mockReturnValue(false);
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('nutricionista') as never, loading: false, refresh: async () => {} });
    renderHeader();
    expect(screen.queryByText('Solicitudes')).not.toBeInTheDocument();
  });

  it('el psicólogo no ve «Mi panel» del paciente; sí «Notificaciones»', () => {
    vi.mocked(useAuth).mockReturnValue({ session: sessionFor('psicologo') as never, loading: false, refresh: async () => {} });
    renderHeader();
    expect(document.querySelector('a[href="/mi-panel"]')).not.toBeInTheDocument();
    expect(document.querySelector('a[href="/notificaciones"]')).toBeInTheDocument();
  });
});
