import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo, type GuideEntry } from '../../data';
import GuiaSemanal from './GuiaSemanal';

vi.mock('../../data', () => ({
  repo: { listGuide: vi.fn() },
}));

const mock = vi.mocked(repo);

function entrada(n: number, over: Partial<GuideEntry> = {}): GuideEntry {
  return {
    id: `e${n}`,
    slug: `e-${n}`,
    category: 'hidratacion',
    title: `Consejo ${n}`,
    summary: `Resumen ${n}`,
    objective: null,
    do_items: [`Sí ${n}`],
    avoid_items: [`Evita ${n}`],
    steps: [`Paso ${n}`],
    source: null,
    published: true,
    sort: n,
    updated_at: '2026-11-01T00:00:00Z',
    ...over,
  };
}

function renderizar(semana = 0) {
  return render(
    <MemoryRouter>
      <GuiaSemanal semana={semana} />
    </MemoryRouter>,
  );
}

describe('GuiaSemanal', () => {
  beforeEach(() => {
    mock.listGuide.mockReset();
  });

  it('muestra cargando mientras llega la guía', () => {
    mock.listGuide.mockReturnValue(new Promise(() => {}));
    renderizar();
    expect(screen.getByRole('status')).toHaveTextContent('Cargando consejos');
  });

  it('con error muestra el mensaje y Reintentar, que vuelve a pedir la guía', async () => {
    const user = userEvent.setup();
    mock.listGuide.mockRejectedValueOnce(new Error('falla'));
    mock.listGuide.mockResolvedValueOnce([entrada(1)]);
    renderizar();
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal');
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { name: 'Consejos de esta semana' })).toBeInTheDocument();
    expect(mock.listGuide).toHaveBeenCalledTimes(2);
  });

  it('sin entradas publicadas no muestra nada', async () => {
    mock.listGuide.mockResolvedValue([entrada(1, { published: false })]);
    const { container } = renderizar();
    await waitFor(() => expect(mock.listGuide).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
    expect(container).toBeEmptyDOMElement();
  });

  it('muestra 3 consejos de la semana, con el pie de la guía y el rótulo', async () => {
    mock.listGuide.mockResolvedValue([entrada(1), entrada(2), entrada(3), entrada(4)]);
    renderizar(0);
    expect(await screen.findByRole('heading', { name: 'Consejos de esta semana' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Consejo 1' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Consejo 3' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Consejo 4' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver toda la guía' })).toHaveAttribute('href', '/guia');
    expect(screen.getByText('Contenido general; no reemplaza a tu nutricionista.')).toBeInTheDocument();
  });

  it('cambia los consejos según la semana', async () => {
    mock.listGuide.mockResolvedValue([entrada(1), entrada(2), entrada(3), entrada(4)]);
    renderizar(1);
    expect(await screen.findByRole('heading', { name: 'Consejo 4' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Consejo 1' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Consejo 3' })).not.toBeInTheDocument();
  });

  it('«Ver consejo» despliega Sí, Evita y Pasos y actualiza aria-expanded', async () => {
    const user = userEvent.setup();
    mock.listGuide.mockResolvedValue([entrada(1)]);
    renderizar();
    const boton = await screen.findByRole('button', { name: 'Ver consejo' });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('Sí 1').closest('[hidden]')).not.toBeNull();

    await user.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Sí 1').closest('[hidden]')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Sí' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Evita' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pasos' })).toBeInTheDocument();
    expect(screen.getByText('Paso 1')).toBeInTheDocument();

    await user.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'false');
  });

  it('omite las secciones vacías del consejo', async () => {
    mock.listGuide.mockResolvedValue([entrada(1, { do_items: [], avoid_items: [], steps: ['Solo paso'] })]);
    renderizar();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Ver consejo' }));
    expect(screen.queryByRole('heading', { name: 'Sí' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Evita' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pasos' })).toBeInTheDocument();
  });
});
