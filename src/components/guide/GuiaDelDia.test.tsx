import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repo, type GuideEntry } from '../../data';
import GuiaDelDia from './GuiaDelDia';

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

function renderizar(dia = 1) {
  return render(
    <MemoryRouter>
      <GuiaDelDia dia={dia} />
    </MemoryRouter>,
  );
}

describe('GuiaDelDia', () => {
  beforeEach(() => {
    mock.listGuide.mockReset();
  });

  it('mientras carga muestra «Cargando la guía de hoy…»', () => {
    mock.listGuide.mockReturnValue(new Promise(() => {}));
    renderizar();
    expect(screen.getByRole('status')).toHaveTextContent('Cargando la guía de hoy…');
  });

  it('con error muestra el mensaje y Reintentar, que vuelve a pedir la guía', async () => {
    const user = userEvent.setup();
    mock.listGuide.mockRejectedValueOnce(new Error('falla'));
    mock.listGuide.mockResolvedValueOnce([entrada(1)]);
    renderizar();
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal');
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Guía de hoy · Día 1')).toBeInTheDocument();
    expect(mock.listGuide).toHaveBeenCalledTimes(2);
  });

  it('sin entradas publicadas no pinta nada', async () => {
    mock.listGuide.mockResolvedValue([entrada(1, { published: false })]);
    const { container } = renderizar();
    await waitFor(() => expect(mock.listGuide).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
    expect(container).toBeEmptyDOMElement();
  });

  it('muestra el eyebrow con el día, un solo consejo y el pie de la guía', async () => {
    mock.listGuide.mockResolvedValue([entrada(1), entrada(2), entrada(3)]);
    renderizar(3);
    expect(await screen.findByText('Guía de hoy · Día 3')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Consejo 3' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Consejo 1' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Consejo 2' })).not.toBeInTheDocument();
    expect(screen.getByText('Contenido general; no reemplaza a tu nutricionista.')).toBeInTheDocument();
  });

  it('enlaza a la guía completa con «Ver toda la guía»', async () => {
    mock.listGuide.mockResolvedValue([entrada(1)]);
    renderizar();
    expect(await screen.findByRole('link', { name: 'Ver toda la guía' })).toHaveAttribute('href', '/guia');
  });

  it('variante compacta mientras carga: no pinta nada', () => {
    mock.listGuide.mockReturnValue(new Promise(() => {}));
    const { container } = render(
      <MemoryRouter>
        <GuiaDelDia dia={2} compacta />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(container).toBeEmptyDOMElement();
  });

  it('variante compacta: una línea «Consejo del día: <título>» que abre el consejo en una ventana, sin salir de la pantalla', async () => {
    mock.listGuide.mockResolvedValue([entrada(1), entrada(2)]);
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <GuiaDelDia dia={2} compacta />
      </MemoryRouter>,
    );
    const boton = await screen.findByRole('button', { name: /Consejo del día: Consejo 2/ });
    expect(screen.queryByRole('link', { name: /Consejo del día/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(boton);
    const ventana = screen.getByRole('dialog', { name: 'Consejo del día' });
    expect(ventana).toHaveTextContent('Contenido general; no reemplaza a tu nutricionista.');
    expect(screen.getByRole('button', { name: 'Cerrar' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(boton);
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(boton).toHaveFocus();
  });

  it('variante compacta con error: no muestra alerta', async () => {
    mock.listGuide.mockRejectedValue(new Error('falla'));
    const { container } = render(
      <MemoryRouter>
        <GuiaDelDia dia={1} compacta />
      </MemoryRouter>,
    );
    await waitFor(() => expect(mock.listGuide).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(container).toBeEmptyDOMElement();
  });

  it('«Ver consejo» despliega Sí, Evita y Pasos', async () => {
    const user = userEvent.setup();
    mock.listGuide.mockResolvedValue([entrada(1)]);
    renderizar();
    const boton = await screen.findByRole('button', { name: 'Ver consejo' });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    await user.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('heading', { name: 'Sí' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Evita' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pasos' })).toBeInTheDocument();
    expect(screen.getByText('Paso 1')).toBeInTheDocument();
  });
});
