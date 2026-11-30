import { describe, expect, it } from 'vitest';
import { whatsappLink } from './whatsapp';

describe('whatsappLink', () => {
  it('codifica tildes y espacios (encodeURIComponent) y no lleva número', () => {
    const url = whatsappLink('Hola, quiero agendar una cita con Ana (psicóloga/a de VITGO).');
    expect(url.startsWith('https://wa.me/?text=')).toBe(true);
    expect(url).toBe(
      'https://wa.me/?text=' + encodeURIComponent('Hola, quiero agendar una cita con Ana (psicóloga/a de VITGO).'),
    );
    expect(url).toContain('%C3%B3');
    expect(url).not.toMatch(/wa\.me\/\d/);
  });
});
