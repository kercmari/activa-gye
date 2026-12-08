import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import CreditoFoto, { esReferencial } from './CreditoFoto';

const base = { author: 'Ana Pérez', license: 'CC BY 2.0', license_url: 'https://creativecommons.org/licenses/by/2.0/', source_url: 'https://www.flickr.com/photos/x/1' };

describe('CreditoFoto', () => {
  it('sin crédito no muestra nada', () => {
    const { container } = render(<CreditoFoto credito={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('referencial: lo dice y enlaza autor y licencia', () => {
    render(<CreditoFoto credito={{ ...base, kind: 'referencial' }} />);
    expect(screen.getByText(/Foto referencial de la actividad, no del lugar\./)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ana Pérez' })).toHaveAttribute('href', base.source_url);
    expect(screen.getByRole('link', { name: 'CC BY 2.0' })).toHaveAttribute('href', base.license_url);
  });

  it('del lugar: «Foto del lugar.»; sin enlace de licencia muestra el texto', () => {
    render(<CreditoFoto credito={{ ...base, license_url: null, kind: 'lugar' }} />);
    expect(screen.getByText(/Foto del lugar\./)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'CC BY 2.0' })).not.toBeInTheDocument();
    expect(screen.getByText(/CC BY 2\.0/)).toBeInTheDocument();
  });

  it('esReferencial', () => {
    expect(esReferencial({ ...base, kind: 'referencial' })).toBe(true);
    expect(esReferencial({ ...base, kind: 'lugar' })).toBe(false);
    expect(esReferencial(undefined)).toBe(false);
  });
});
