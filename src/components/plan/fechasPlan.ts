/** Fechas del plan del paciente (sin depender de la zona horaria del navegador). */

/** Hoy en Guayaquil, como 'AAAA-MM-DD'. */
export function todayGuayaquil(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

const TIPOS: Record<string, string> = { dieta: 'Dieta', rutina: 'Rutina', recomendacion: 'Recomendación' };

/** «Dieta», «Rutina» o «Recomendación». */
export function tipoReceta(kind: string): string {
  return TIPOS[kind] ?? 'Receta';
}

const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** «Lunes, 8 de diciembre de 2026» desde 'AAAA-MM-DD'. */
export function fechaLarga(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const fecha = new Date(Date.UTC(y, m - 1, d));
  return `${DIAS_SEMANA[(fecha.getUTCDay() + 6) % 7]}, ${fecha.getUTCDate()} de ${MESES[fecha.getUTCMonth()]} de ${fecha.getUTCFullYear()}`;
}
