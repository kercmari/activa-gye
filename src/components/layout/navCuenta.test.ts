import { describe, expect, it } from 'vitest';
import { destinosDe, esProfesional, inicioDe } from './navCuenta';

describe('esProfesional', () => {
  it('solo nutricionista y psicólogo', () => {
    expect(esProfesional('nutricionista')).toBe(true);
    expect(esProfesional('psicologo')).toBe(true);
    expect(esProfesional('usuario')).toBe(false);
    expect(esProfesional('admin')).toBe(false);
    expect(esProfesional(undefined)).toBe(false);
  });
});

describe('inicioDe', () => {
  it('nutricionista: solicitudes con fase 2, perfil sin ella', () => {
    expect(inicioDe('nutricionista', true, false)).toBe('/nutri/solicitudes');
    expect(inicioDe('nutricionista', false, true)).toBe('/perfil');
  });
  it('psicólogo: citas con fase 3, perfil sin ella', () => {
    expect(inicioDe('psicologo', false, true)).toBe('/psico');
    expect(inicioDe('psicologo', true, false)).toBe('/perfil');
  });
  it('admin y paciente', () => {
    expect(inicioDe('admin', true, true)).toBe('/admin');
    expect(inicioDe('usuario', true, true)).toBe('/mi-plan/hoy');
  });
});

describe('destinosDe nutricionista', () => {
  it('con fase 2: Inicio (tablero), Solicitudes, Pacientes, Citas y Perfil', () => {
    expect(destinosDe('nutricionista', true, false).map((d) => d.label)).toEqual(['Inicio', 'Solicitudes', 'Pacientes', 'Citas', 'Perfil']);
    expect(destinosDe('nutricionista', true, false)[0]).toMatchObject({ to: '/nutri', end: true });
  });
});
