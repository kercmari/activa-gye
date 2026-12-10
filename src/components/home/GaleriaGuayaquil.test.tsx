import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import GaleriaGuayaquil from './GaleriaGuayaquil';

const FOTOS = [
  { id: '0ca0bdd8-4ff4-12cf-fda9-0cd9a3970f89', nombre: '44KO Boxing Club', foto: '/img/lugares/way-434545840-mly1.webp', autor: 'kaartcam (Mapillary)', licencia: 'CC BY-SA 4.0' },
];
const NUMERO_FOTOS = 8;

function renderGaleria() {
  return render(
    <MemoryRouter>
      <GaleriaGuayaquil />
    </MemoryRouter>,
  );
}

describe('GaleriaGuayaquil', () => {
  it('muestra el título y un video con poster y sin carga automática', () => {
    const { container } = renderGaleria();
    expect(screen.getByRole('heading', { name: 'Guayaquil en movimiento' })).toBeInTheDocument();
    const video = container.querySelector('video');
    expect(video).not.toBeNull();
    expect(video).toHaveAttribute('poster', '/video/psicologia-portada.jpg');
    expect(video).toHaveAttribute('preload', 'none');
    expect(video).toHaveAttribute('src', '/video/psicologia-portada.mp4');
    expect(video).not.toHaveAttribute('autoplay');
    expect(video).toHaveAttribute('controls');
  });

  it('muestra una foto por lugar, con carga diferida, nombre, crédito y enlace al lugar', () => {
    renderGaleria();
    const imagenes = screen.getAllByRole('img');
    expect(imagenes).toHaveLength(NUMERO_FOTOS);
    for (const img of imagenes) expect(img).toHaveAttribute('loading', 'lazy');

    const primera = FOTOS[0];
    expect(screen.getByRole('link', { name: primera.nombre })).toHaveAttribute('href', `/lugares/${primera.id}`);
    const figura = screen.getByRole('link', { name: primera.nombre }).closest('figure');
    expect(figura).toHaveTextContent(`${primera.autor} · ${primera.licencia}`);
    expect(screen.getByRole('img', { name: `Foto de ${primera.nombre} en Guayaquil` })).toHaveAttribute('src', primera.foto);
  });

});
