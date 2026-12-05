import type { NutritionistCard as NutricionistaVitrina } from '../../data';
import { Button } from '../ui/Button';

/** Iniciales: primera letra de las dos primeras palabras. */
function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

interface Props {
  nutri: NutricionistaVitrina;
  onSolicitar: (nutri: NutricionistaVitrina) => void;
}

/** Tarjeta de un nutricionista en la vitrina. Sin cupo, el botón queda deshabilitado. */
export default function NutricionistaCard({ nutri, onSolicitar }: Props) {
  const { full_name, avatar_url, specialty, years_experience, bio, has_room } = nutri;

  return (
    <article aria-label={full_name} className="flex flex-col rounded-[2rem] bg-white p-6 text-center shadow-xl shadow-navy-900/5">
      <div className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-sky-100 text-xl font-extrabold text-navy-900" aria-hidden="true">
        {avatar_url ? <img src={avatar_url} alt="" className="h-full w-full object-cover" /> : iniciales(full_name)}
      </div>

      <h3 className="mt-4 text-xl font-extrabold text-navy-900">{full_name}</h3>
      {specialty ? <p className="mt-1 text-slate-500">{specialty}</p> : null}
      {years_experience !== null ? (
        <p className="mt-1 text-sm text-slate-600">
          {years_experience} {years_experience === 1 ? 'año' : 'años'} de experiencia
        </p>
      ) : null}
      {bio ? <p className="mt-3 line-clamp-3 text-sm text-slate-600">{bio}</p> : null}

      <div className="mt-auto pt-5">
        {has_room ? (
          <Button variant="primary" className="w-full" aria-label={`Solicitar a ${full_name}`} onClick={() => onSolicitar(nutri)}>
            Solicitar
          </Button>
        ) : (
          <button type="button" disabled aria-label="Sin cupo por ahora" className="w-full cursor-not-allowed rounded-full bg-slate-200 px-5 py-3 font-bold text-slate-500">
            Sin cupo por ahora
          </button>
        )}
      </div>
    </article>
  );
}
