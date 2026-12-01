import { ExternalLink, Plus } from 'lucide-react';
import type { Psicologo } from '../../data/psicologos';
import { whatsappLink } from '../../lib/whatsapp';

interface Props {
  psicologo: Psicologo;
}

/** Iniciales: primera letra de las dos primeras palabras. */
function initials(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

/** Calificación con coma decimal, p. ej. «4,9». */
function formatRating(value: number): string {
  return value.toFixed(1).replace('.', ',');
}

/** Tarjeta de un psicólogo (perfil de demostración). */
export default function PsicologoCard({ psicologo }: Props) {
  const { nombre, especialidad, pacientes, anios, calificacion } = psicologo;

  const stats = [
    { value: String(pacientes), label: 'Pacientes' },
    { value: String(anios), label: 'Años de exp.' },
    { value: formatRating(calificacion), label: 'Calificación' },
  ];

  const redes = psicologo.redes ?? {};
  const socials = [
    { label: 'Instagram', url: redes.instagram },
    { label: 'Facebook', url: redes.facebook },
    { label: 'TikTok', url: redes.tiktok },
    { label: 'Sitio web', url: redes.web },
  ].filter((red): red is { label: string; url: string } => Boolean(red.url));

  return (
    <article aria-label={nombre} className="overflow-hidden rounded-[2rem] bg-white shadow-xl shadow-navy-900/5">
      <div className="relative h-28 bg-gradient-to-br from-sky-100 via-sky-50 to-white">
        <a
          href={whatsappLink(`Hola, quiero agendar una cita con ${nombre} (psicólogo/a de VITGO).`)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Contactar a ${nombre} por WhatsApp`}
          className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/90 px-4 py-2 text-sm font-bold text-navy-900 shadow transition-colors hover:bg-white"
        >
          Contactar
          <Plus className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>

      <div className="relative z-10 -mt-12 flex flex-col items-center px-6 pb-6 text-center">
        <div className="rounded-full bg-[conic-gradient(#f97316,#facc15,#22c55e,#3b82f6,#a855f7,#f97316)] p-[3px]">
          <div className="rounded-full bg-white p-[3px]">
            <div
              className="flex h-[90px] w-[90px] items-center justify-center rounded-full bg-sky-100 text-2xl font-extrabold text-navy-900"
              aria-hidden="true"
            >
              {initials(nombre)}
            </div>
          </div>
        </div>

        <h3 className="mt-4 text-xl font-extrabold text-navy-900">{nombre}</h3>
        <p className="mt-1 text-slate-500">{especialidad}</p>

        <div className="mt-5 w-full rounded-2xl bg-slate-50 py-4">
          <dl className="grid grid-cols-3 divide-x divide-slate-200">
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse px-2">
                <dt className="text-xs text-slate-500">{stat.label}</dt>
                <dd className="text-lg font-extrabold text-navy-900">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {socials.length > 0 ? (
          <div className="mt-5 flex items-center justify-center gap-3 text-slate-500">
            {socials.map(({ label, url }) => (
              <a
                key={label}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${label} de ${nombre}`}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 transition-colors hover:bg-sky-100 hover:text-navy-900"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}
