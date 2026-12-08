/** Tarjeta «Tu estado inicial»: IMC y estimación básica (sin IA) a partir de la ficha guardada. */
import type { PatientIntake, Profile } from '../../data';
import { buildBasicGuide } from '../../lib/nutrition/guide';
import { ageFromBirth } from '../nutrition/labels';
import { imc } from './ficha';

interface Props {
  intake: PatientIntake;
  profile: Profile;
}

export default function EstadoInicial({ intake, profile }: Props) {
  const { value: bmi, label: bmiLabel } = imc(intake.weight_kg, intake.height_cm);
  const age = ageFromBirth(profile.birth_date);
  const { sex } = profile;
  const { goal, activity_level: activity } = intake;
  const guide = age !== null && sex && goal && activity
    ? buildBasicGuide({
      age,
      sex,
      height_cm: intake.height_cm,
      weight_kg: intake.weight_kg,
      activity_level: activity,
      goal,
      restrictions: null,
      health_conditions: intake.health_notes,
    })
    : null;

  return (
    <section aria-labelledby="estado-inicial" className="rounded-[1.75rem] bg-white px-5 py-4 shadow-xl shadow-navy-900/5 md:px-6">
      <h2 id="estado-inicial" className="text-sm font-extrabold text-navy-900">Tu estado inicial</h2>
      <p className="mt-1 text-navy-900">
        <span className="font-bold">IMC {bmi.toFixed(1)} · {bmiLabel}</span>
        {guide ? <span>{` · ~${guide.daily_kcal} kcal al día`}</span> : null}
      </p>
      <p className="mt-1 text-xs text-slate-500">
        {guide
          ? 'Estimación orientativa; tu nutricionista te dará tu plan.'
          : 'Agrega objetivo y nivel de actividad para ver tus calorías del día.'}
      </p>
    </section>
  );
}
