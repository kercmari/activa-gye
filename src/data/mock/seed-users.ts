/**
 * Cuentas de prueba del simulador (solo existen en este navegador). Se crean si no existen.
 * Contraseñas con el mismo hash que signUp. Documentadas en docs/entrega/CUENTAS-DE-PRUEBA.md.
 */
import type { Profile, ProgressEntry, Role } from '../types';
import { readTable, writeTable, hashPassword, nowIso, type StoredUser } from './store';

interface SeedAccount {
  id: string;
  email: string;
  password: string;
  full_name: string;
  role: Role;
  birth_date: string | null;
  goal: Profile['goal'];
  /** Solo la dueña (admin con fases) cambia las fases. */
  manages_phases?: boolean;
  /** Psicólogo aprobado: especialidad y años (la vitrina los muestra). */
  specialty?: string;
  years_experience?: number;
}

const SEED_ACCOUNTS: SeedAccount[] = [
  { id: 'seed-admin', email: 'admin@activagye.test', password: 'ActivaAdmin2026!', full_name: 'Administración VITGO', role: 'admin', birth_date: null, goal: null, manages_phases: true },
  // Admin sin permiso de fases: ve Aprobaciones, no cambia las fases.
  { id: 'seed-admin2', email: 'admin2@activagye.test', password: 'ActivaAdmin2026!', full_name: 'Administración VITGO (sin fases)', role: 'admin', birth_date: null, goal: null, manages_phases: false },
  { id: 'seed-nutri', email: 'nutri@activagye.test', password: 'ActivaNutri2026!', full_name: 'Nutricionista de prueba', role: 'nutricionista', birth_date: null, goal: null },
  { id: 'seed-usuario', email: 'usuario@activagye.test', password: 'ActivaUser2026!', full_name: 'Usuario de prueba', role: 'usuario', birth_date: '2000-05-10', goal: 'bajar_peso' },
  // Psicólogo aprobado (demo de la vitrina con fase 3). Se aprueba como cualquier otro: role «psicologo».
  { id: 'seed-psico', email: 'psicologo@activagye.test', password: 'ActivaPsico2026!', full_name: 'Psicólogo de prueba', role: 'psicologo', birth_date: null, goal: null, specialty: 'Ansiedad y estrés', years_experience: 5 },
  // Nutricionista sin cupo: sus 3 pacientes (plan gratis) la llenan; no aparece al elegir nutricionista.
  { id: 'seed-nutri-lleno', email: 'nutri-lleno@activagye.test', password: 'ActivaNutri2026!', full_name: 'Nutricionista sin cupo', role: 'nutricionista', birth_date: null, goal: null },
];

/** Fecha 'AAAA-MM-DD' en hora local, `daysAgo` días antes de hoy. */
function dateKeyDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Últimas 4 semanas del usuario de prueba: peso 78 → 76,5. */
function seedProgress(userId: string): ProgressEntry[] {
  const rows: { daysAgo: number; weight: number; minutes: number; activity: string }[] = [
    { daysAgo: 28, weight: 78, minutes: 30, activity: 'Caminata' },
    { daysAgo: 21, weight: 77.3, minutes: 45, activity: 'Funcional' },
    { daysAgo: 14, weight: 76.9, minutes: 40, activity: 'Natación' },
    { daysAgo: 7, weight: 76.5, minutes: 50, activity: 'Funcional' },
  ];
  const created = nowIso();
  return rows.map((r, i) => ({
    id: `seed-progress-${i + 1}`,
    user_id: userId,
    entry_date: dateKeyDaysAgo(r.daysAgo),
    weight_kg: r.weight,
    active_minutes: r.minutes,
    activity: r.activity,
    note: null,
    created_at: created,
  }));
}

/** Crea las cuentas de prueba que falten. Es idempotente. */
export async function ensureSeedUsers(): Promise<void> {
  const missingNow = () => SEED_ACCOUNTS.filter((s) => !readTable<StoredUser>('users').some((u) => u.email === s.email));
  if (missingNow().length === 0) return;

  const created = nowIso();
  const toCreate = missingNow();
  const users: StoredUser[] = [];
  for (const s of toCreate) {
    users.push({
      id: s.id,
      email: s.email,
      password_hash: await hashPassword(s.email, s.password),
      profile: {
        id: s.id,
        full_name: s.full_name,
        birth_date: s.birth_date,
        sex: null,
        phone: null,
        sector_id: null,
        goal: s.goal,
        activity_level: null,
        role: s.role,
        created_at: created,
        updated_at: created,
        manages_phases: s.manages_phases ?? false,
        ...(s.role === 'psicologo'
          ? { requested_role: 'psicologo' as const, nutri_status: 'aprobado' as const, specialty: s.specialty ?? null, years_experience: s.years_experience ?? null, bio: null }
          : {}),
      },
    });
  }

  // Releer antes de escribir: otra llamada pudo crear alguna mientras se calculaban los hashes.
  const current = readTable<StoredUser>('users');
  const fresh = users.filter((u) => !current.some((c) => c.email === u.email));
  if (fresh.length === 0) return;
  writeTable('users', [...current, ...fresh]);

  if (fresh.some((u) => u.id === 'seed-usuario')) {
    const progress = readTable<ProgressEntry>('progress_entries');
    writeTable('progress_entries', [...progress, ...seedProgress('seed-usuario')]);
  }

  if (fresh.some((u) => u.id === 'seed-nutri-lleno')) {
    const created = nowIso();
    const pacientes = ['seed-lleno-1', 'seed-lleno-2', 'seed-lleno-3'].map((patient_id, i) => ({
      id: `seed-lleno-atencion-${i + 1}`, patient_id, nutritionist_id: 'seed-nutri-lleno', status: 'aceptada',
      message: null, created_at: created, accepted_at: created, closed_at: null, origin: 'plataforma',
    }));
    writeTable('care_requests', [...readTable<Record<string, unknown>>('care_requests'), ...pacientes]);
  }
}
