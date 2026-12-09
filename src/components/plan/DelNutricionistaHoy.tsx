/** Lo que el nutricionista dejó para hoy: receta del día y seguimiento con fecha de hoy, dentro de «Tu lista de hoy». */
import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { repo, type Followup, type PlanDay } from '../../data';
import { useAuth } from '../../auth/AuthContext';
import { usePhase } from '../../auth/SettingsContext';
import { PlanDayCard } from './RecetasPaciente';
import { todayGuayaquil } from './fechasPlan';

/** Bloque «Seguimiento» de un día: peso, cintura, observaciones y recomendaciones (solo lo que tiene datos). */
export function SeguimientoDelDia({ seguimiento }: { seguimiento: Followup }) {
  const medidas = [
    seguimiento.weight_kg !== null ? `Peso: ${seguimiento.weight_kg} kg` : null,
    seguimiento.waist_cm !== null ? `Cintura: ${seguimiento.waist_cm} cm` : null,
  ].filter((m): m is string => m !== null);

  return (
    <div className="space-y-3">
      <p className="eyebrow text-brand-orange">Seguimiento</p>
      {medidas.length > 0 ? <p className="font-semibold text-navy-900">{medidas.join(' · ')}</p> : null}
      {seguimiento.observations ? (
        <div>
          <p className="text-sm font-bold text-navy-900">Observaciones</p>
          <p className="mt-1 whitespace-pre-line text-slate-700">{seguimiento.observations}</p>
        </div>
      ) : null}
      {seguimiento.recommendations ? (
        <div>
          <p className="text-sm font-bold text-navy-900">Recomendaciones</p>
          <p className="mt-1 whitespace-pre-line text-slate-700">{seguimiento.recommendations}</p>
        </div>
      ) : null}
    </div>
  );
}

interface DatosDeHoy {
  plan: PlanDay | null;
  seguimiento: Followup | null;
}

/** Desplegable «De tu nutricionista» con la receta de hoy y el seguimiento de hoy. Sin datos de hoy, no muestra nada. */
export function DelNutricionistaHoy() {
  const phase2 = usePhase(2);
  const { session } = useAuth();
  const miId = session?.user.id ?? null;
  const [datos, setDatos] = useState<DatosDeHoy | null>(null);

  useEffect(() => {
    if (!phase2 || !miId) return;
    let vivo = true;
    const hoy = todayGuayaquil();
    Promise.all([repo.listPlanDays(miId, hoy, hoy), repo.listFollowups(miId)])
      .then(([dias, seguimientos]) => {
        if (!vivo) return;
        setDatos({
          plan: dias[0] ?? null,
          seguimiento: seguimientos.find((s) => s.followup_date === hoy) ?? null,
        });
      })
      .catch(() => {
        // Es opcional: si falla, la sección simplemente no aparece.
        if (vivo) setDatos(null);
      });
    return () => {
      vivo = false;
    };
  }, [phase2, miId]);

  if (!phase2 || !datos || (!datos.plan && !datos.seguimiento)) return null;

  return (
    <details className="group mt-5 rounded-2xl border border-slate-200 p-4">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-extrabold text-navy-900 [&::-webkit-details-marker]:hidden">
        <span>
          <span>De tu nutricionista</span>
          {datos.seguimiento ? <span className="font-bold text-brand-orange"> · Seguimiento</span> : null}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="mt-4 space-y-6">
        {datos.plan ? <PlanDayCard plan={datos.plan} /> : null}
        {datos.seguimiento ? <SeguimientoDelDia seguimiento={datos.seguimiento} /> : null}
      </div>
    </details>
  );
}
