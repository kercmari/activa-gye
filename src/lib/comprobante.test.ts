import { describe, expect, it } from 'vitest';
import { COMPROBANTE_MAX, EXTENSION_COMPROBANTE, validarComprobante } from './comprobante';

const archivo = (type: string, size = 1024) => new File([new Uint8Array(size)], 'x', { type });

describe('validarComprobante', () => {
  it('acepta foto JPG, PNG, WEBP y PDF de hasta 5 MB', () => {
    expect(validarComprobante(archivo('image/jpeg'))).toBeNull();
    expect(validarComprobante(archivo('image/png'))).toBeNull();
    expect(validarComprobante(archivo('image/webp'))).toBeNull();
    expect(validarComprobante(archivo('application/pdf'))).toBeNull();
  });

  it('rechaza otros tipos con COMPROBANTE_TIPO', () => {
    expect(validarComprobante(archivo('text/plain'))).toBe('COMPROBANTE_TIPO');
    expect(validarComprobante(archivo('image/gif'))).toBe('COMPROBANTE_TIPO');
  });

  it('rechaza más de 5 MB con COMPROBANTE_GRANDE y acepta justo 5 MB', () => {
    expect(validarComprobante(archivo('application/pdf', COMPROBANTE_MAX + 1))).toBe('COMPROBANTE_GRANDE');
    expect(validarComprobante(archivo('application/pdf', COMPROBANTE_MAX))).toBeNull();
  });

  it('tiene extensión para cada tipo aceptado', () => {
    expect(EXTENSION_COMPROBANTE['image/jpeg']).toBe('jpg');
    expect(EXTENSION_COMPROBANTE['application/pdf']).toBe('pdf');
  });
});
