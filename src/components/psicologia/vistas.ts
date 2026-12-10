import type { Psychologist } from '../../data';
import type { Psicologo } from '../../data/psicologos';

/** Lo que la tarjeta muestra, sea un psicólogo real o un perfil de demostración. */
export interface VistaPsicologo {
  id: string;
  nombre: string;
  especialidad: string | null;
  bio: string | null;
  stats: { label: string; value: string }[];
  /** Los perfiles de demostración nunca agendan. */
  demo: boolean;
  /** Ruta de la foto en el bucket `avatars` (vacía en demostración). */
  fotoPath?: string | null;
}

/** Vista de un psicólogo aprobado (vitrina real). */
export function vistaReal(p: Psychologist): VistaPsicologo {
  const stats = [
    { label: 'Años de exp.', value: p.years_experience == null ? '—' : String(p.years_experience) },
    { label: 'Citas', value: String(p.appointments_done) },
  ];
  return { id: p.id, nombre: p.full_name, especialidad: p.specialty, bio: p.bio, stats, demo: false, fotoPath: p.avatar_url };
}

/** Vista de un perfil de demostración (ficticio). */
export function vistaDemo(p: Psicologo): VistaPsicologo {
  const stats = [
    { label: 'Pacientes', value: String(p.pacientes) },
    { label: 'Años de exp.', value: String(p.anios) },
  ];
  return { id: p.id, nombre: p.nombre, especialidad: p.especialidad, bio: null, stats, demo: true, fotoPath: null };
}
