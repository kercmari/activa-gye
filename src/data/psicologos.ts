export interface Psicologo {
  id: string;
  nombre: string;
  especialidad: string;
  pacientes: number;
  anios: number;
  calificacion: number;
  /** Redes sociales (URLs). La fila de redes solo se muestra si hay al menos una. */
  redes?: { instagram?: string; facebook?: string; tiktok?: string; web?: string };
}

/** Perfiles de demostración (personas inventadas). No son psicólogos reales y no tienen redes. */
export const PSICOLOGOS_DEMO: Psicologo[] = [
  { id: 'demo-1', nombre: 'Valeria Mendoza', especialidad: 'Ansiedad y estrés', pacientes: 212, anios: 9, calificacion: 4.9 },
  { id: 'demo-2', nombre: 'Andrés Cedeño', especialidad: 'Terapia de pareja', pacientes: 148, anios: 7, calificacion: 4.8 },
  { id: 'demo-3', nombre: 'Camila Intriago', especialidad: 'Adolescentes', pacientes: 96, anios: 4, calificacion: 4.7 },
  { id: 'demo-4', nombre: 'Javier Loor', especialidad: 'Duelo y pérdidas', pacientes: 301, anios: 15, calificacion: 5.0 },
  { id: 'demo-5', nombre: 'Daniela Párraga', especialidad: 'Autoestima', pacientes: 64, anios: 3, calificacion: 4.6 },
  { id: 'demo-6', nombre: 'Mateo Zambrano', especialidad: 'Psicología deportiva', pacientes: 118, anios: 6, calificacion: 4.5 },
];
