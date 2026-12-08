import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import AdminShell from '../../components/admin/AdminShell';
import { repo } from '../../data';
import { useAuth } from '../../auth/AuthContext';
import { useSettings, usePhase } from '../../auth/SettingsContext';
import { usePendingCount } from '../../components/admin/usePendingCount';

/** Solicitudes de nutricionista abiertas. Null mientras carga o si falla: el contador es un extra. */
function useAbiertasNutri(enabled: boolean): number | null {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    Promise.resolve()
      .then(() => repo.adminListCareRequests())
      .then((filas) => { if (alive) setCount(filas.filter((f) => f.status === 'abierta').length); })
      .catch(() => { if (alive) setCount(null); });
    return () => { alive = false; };
  }, [enabled]);

  return count;
}

interface Tarjeta {
  to: string;
  titulo: string;
  texto: string;
  /** Fase que debe estar encendida para que la tarjeta aparezca. */
  phase?: 2 | 3;
  /** Muestra cuántas solicitudes de nutricionista siguen abiertas. */
  abiertas?: boolean;
}

const TARJETAS: Tarjeta[] = [
  { to: '/admin/lugares', titulo: 'Lugares', texto: 'Crea, edita y revisa los lugares deportivos de Guayaquil.' },
  { to: '/admin/plantillas', titulo: 'Plantillas', texto: 'Crea y revisa las plantillas de comidas y rutinas que reciben los pacientes.' },
  { to: '/admin/guia', titulo: 'Guía', texto: 'Escribe y actualiza las entradas de la guía pública.' },
  { to: '/admin/datos-lugares', titulo: 'Datos de lugares', texto: 'Completa horarios, precios y datos de cada lugar.', phase: 3 },
  { to: '/admin/suscripciones', titulo: 'Suscripciones', texto: 'Revisa las solicitudes que llegan por correo y las suscripciones activas.' },
  { to: '/admin/planes', titulo: 'Planes y correo', texto: 'Edita los precios y límites de los planes, el plan gratis y el correo de la administración.' },
  { to: '/admin/usuarios', titulo: 'Usuarios', texto: 'Consulta las cuentas registradas y sus roles.' },
  { to: '/admin/mensajes', titulo: 'Mensajes', texto: 'Lee los mensajes enviados desde el formulario de contacto.' },
  { to: '/nutri', titulo: 'Panel nutricionista', texto: 'Abre el panel de nutricionista: solicitudes, pacientes y seguimiento.', phase: 2 },
  { to: '/admin/solicitudes', titulo: 'Solicitudes de nutricionista', texto: 'Mira las solicitudes dirigidas a una nutricionista y responde en su chat.', phase: 2, abiertas: true },
  { to: '/admin/citas', titulo: 'Citas', texto: 'Pide citas a cualquier nutricionista o psicólogo, sin plan, y revisa las tuyas.', phase: 2 },
];

/** Marca de fase: ✓ encendida, ✗ apagada. */
function marca(encendida: boolean): string {
  return encendida ? '✓' : '✗';
}

/** Resumen del panel de administración: enlaces a cada sección. */
export default function AdminHomePage() {
  const { settings } = useSettings();
  const estadoFases = `Fase 1 ${marca(settings.phase1)} · Fase 2 ${marca(settings.phase2)} · Fase 3 ${marca(settings.phase3)}`;
  const { session } = useAuth();
  // Fases solo para la dueña: sin el permiso, su tarjeta no aparece.
  const isDueña = Boolean(session?.profile.manages_phases);
  const phase2 = usePhase(2);
  const phase3 = usePhase(3);
  // Las tarjetas de una fase apagada no se muestran.
  const tarjetas = TARJETAS.filter((t) => (t.phase === 2 ? phase2 : t.phase === 3 ? phase3 : true));
  // Aprobaciones, Suscripciones y Planes y correo se ven siempre, aunque la fase 2 esté apagada.
  const pendientes = usePendingCount(true);
  // Solicitudes de nutricionista abiertas: solo si la fase 2 está encendida (la tarjeta aparece).
  const esAdmin = session?.profile.role === 'admin';
  const abiertas = useAbiertasNutri(esAdmin && phase2);

  return (
    <AdminShell title="Administración">
      <section aria-label="Aprobaciones pendientes" className="mb-5 rounded-[1.75rem] bg-navy-900 p-6 text-white shadow-xl shadow-navy-900/5">
        <h2 className="display text-2xl">
          {pendientes === null ? 'Aprobaciones' : `Aprobaciones pendientes: ${pendientes}`}
        </h2>
        <p className="mt-2 text-sm text-white/80">Suscripciones por aprobar y nutricionistas que esperan revisión.</p>
        <Link to="/admin/aprobaciones" className="mt-4 inline-flex rounded-xl bg-brand-orange px-4 py-2.5 text-sm font-extrabold text-white hover:opacity-90">
          Ir a Aprobaciones
        </Link>
      </section>
      <ul aria-label="Secciones de administración" className="grid gap-5 sm:grid-cols-2">
        {isDueña ? (
          <li>
            <article className="h-full rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
              <h2 className="display text-2xl text-navy-900">
                <Link to="/admin/fases" className="hover:text-brand-orange">Fases</Link>
              </h2>
              <p className="mt-2 text-slate-600">Enciende o apaga cada fase de la plataforma y el cupo de pacientes.</p>
              <p className="mt-4 text-sm font-bold text-navy-900">{estadoFases}</p>
            </article>
          </li>
        ) : null}
        {tarjetas.map((t) => (
          <li key={t.to}>
            <article className="h-full rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
              <h2 className="display text-2xl text-navy-900">
                <Link to={t.to} className="hover:text-brand-orange">{t.titulo}</Link>
              </h2>
              <p className="mt-2 text-slate-600">{t.texto}</p>
              {t.abiertas && abiertas !== null ? (
                <p className="mt-4 text-sm font-bold text-navy-900">Abiertas: {abiertas}</p>
              ) : null}
            </article>
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}
