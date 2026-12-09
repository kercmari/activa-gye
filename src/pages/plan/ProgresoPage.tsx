/** /mi-plan/progreso: secciones en pestañas (Resumen, Mis registros, Mi plan nutricional). La pestaña va en ?seccion=. */
import { type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import Pestanas, { type Pestana } from '../../components/ui/Pestanas';
import { ErrorState, Loading } from '../../components/ui/States';
import { useAuth } from '../../auth/AuthContext';
import { usePhase } from '../../auth/SettingsContext';
import CalendarioTab from '../../components/panel/CalendarioTab';
import { repo, type DailyCheckin, type Trial } from '../../data';
import { useAsync } from '../../components/profile/useAsync';
import { useTrial } from '../../components/plan/useTrial';
import MiniLineChart, { type ChartPoint } from '../../components/plan/MiniLineChart';
import { formatDate } from '../../components/nutrition/labels';

const DIAS_CHEQUEO = 30;
const EMOJI_ANIMO = ['', '😣', '🙁', '😐', '🙂', '😄'];
const NOMBRE_ANIMO = ['', 'Muy mal', 'Mal', 'Regular', 'Bien', 'Muy bien'];

/** «21/11», sin año, para los ejes de los gráficos. */
function corto(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

function promedio(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function resumenPeso(checkins: DailyCheckin[]): string | null {
  const pesos = checkins.filter((c) => c.weight_kg !== null);
  if (pesos.length < 2) return null;
  const delta = (pesos[pesos.length - 1].weight_kg as number) - (pesos[0].weight_kg as number);
  if (Math.abs(delta) < 0.05) return 'Sin cambio';
  const signo = delta > 0 ? '+' : '−';
  return `${signo}${Math.abs(delta).toFixed(1).replace('.', ',')} kg`;
}

function porcentajeItems(trial: Trial): number {
  const total = trial.days.reduce((s, d) => s + d.items_total, 0);
  const hechos = trial.days.reduce((s, d) => s + d.items_done, 0);
  return total === 0 ? 0 : Math.round((hechos / total) * 100);
}

/** Resumen en una sola tarjeta: días, actividades, ánimo promedio (carita) y cambio de peso si hay dos pesos. */
function Resumen({ trial, checkins }: { trial: Trial; checkins: DailyCheckin[] }) {
  const animo = promedio(checkins.map((c) => c.mood));
  const redondo = animo === null ? null : Math.round(animo);
  const completados = trial.days.filter((d) => d.completed_at).length;
  const peso = resumenPeso(checkins);
  const datos: { label: string; value: ReactNode }[] = [
    { label: 'Días cumplidos', value: `${completados} de 7` },
    { label: 'Actividades', value: `${porcentajeItems(trial)}%` },
    {
      label: 'Te sientes',
      value:
        redondo === null ? '—' : (
          <>
            <span aria-hidden="true">{EMOJI_ANIMO[redondo]}</span> {NOMBRE_ANIMO[redondo]}
          </>
        ),
    },
    ...(peso ? [{ label: 'Peso', value: peso }] : []),
  ];
  return (
    <dl className={`grid grid-cols-2 gap-x-4 gap-y-3 rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5 ${datos.length === 4 ? 'md:grid-cols-4' : 'md:grid-cols-3'}`}>
      {datos.map((d) => (
        <div key={d.label}>
          <dt className="text-xs font-bold text-slate-500">{d.label}</dt>
          <dd className="display mt-1 text-xl text-navy-900">{d.value}</dd>
        </div>
      ))}
    </dl>
  );
}

type Seccion = 'resumen' | 'registros' | 'plan';

/** Barras por día de la semana gratis: actividades cumplidas sobre las del día. */
function BarrasDias({ trial }: { trial: Trial }) {
  return (
    <section aria-labelledby="barras-dias" className="rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5">
      <h2 id="barras-dias" className="text-sm font-bold text-slate-500">Por día</h2>
      <ul className="mt-3 grid grid-cols-7 items-end gap-2" style={{ minHeight: '6rem' }}>
        {trial.days.map((d) => {
          const pct = d.items_total === 0 ? 0 : Math.round((d.items_done / d.items_total) * 100);
          const texto = d.items_total === 0 ? 'Sin actividades' : `${d.items_done} de ${d.items_total} actividades`;
          return (
            <li key={d.day_number} className="flex h-full flex-col items-center justify-end gap-2">
              <div
                role="img"
                aria-label={`Día ${d.day_number}: ${texto}`}
                className={`w-full rounded-t-xl ${d.completed_at ? 'bg-brand-blue' : 'bg-brand-orange/70'}`}
                style={{ height: `${Math.max(pct, 4)}%` }}
              />
              <span className="text-xs font-extrabold text-navy-900">D{d.day_number}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Historial({ checkins }: { checkins: DailyCheckin[] }) {
  return (
    <section aria-label="Tus registros diarios" className="rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[26rem] text-left text-sm" aria-label="Tus registros diarios">
          <thead className="text-xs uppercase tracking-[0.15em] text-slate-500">
            <tr>
              <th scope="col" className="py-2 pr-4">Fecha</th>
              <th scope="col" className="py-2 pr-4">Ánimo</th>
              <th scope="col" className="py-2 pr-4">Peso</th>
              <th scope="col" className="py-2">Nota</th>
            </tr>
          </thead>
          <tbody>
            {[...checkins].reverse().map((c) => (
              <tr key={c.id} className="border-t border-slate-100 align-top">
                <td className="py-3 pr-4 font-semibold text-navy-900">{formatDate(c.checkin_date)}</td>
                <td className="py-3 pr-4">
                  <span aria-hidden="true">{EMOJI_ANIMO[c.mood] ?? ''}</span> <span>{c.mood}/5</span>
                </td>
                <td className="py-3 pr-4">{c.weight_kg === null ? '—' : `${c.weight_kg.toFixed(1).replace('.', ',')} kg`}</td>
                <td className="py-3 text-slate-600">{c.note ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Graficos({ checkins }: { checkins: DailyCheckin[] }) {
  const puntos = (valor: (c: DailyCheckin) => number | null): ChartPoint[] =>
    checkins.map((c) => ({ label: corto(c.checkin_date), value: valor(c) }));
  const pesos = checkins.map((c) => c.weight_kg).filter((v): v is number => v !== null);
  const pesoMin = pesos.length ? Math.floor(Math.min(...pesos)) - 1 : 40;
  const pesoMax = pesos.length ? Math.ceil(Math.max(...pesos)) + 1 : 120;

  return (
    <div className="grid grid-cols-2 gap-4">
      <MiniLineChart title="Ánimo" unit="de 5" points={puntos((c) => c.mood)} min={1} max={5} />
      <MiniLineChart title="Peso" unit="kg" points={puntos((c) => c.weight_kg)} min={pesoMin} max={pesoMax} decimals={1} />
    </div>
  );
}

export default function ProgresoPage() {
  const { session } = useAuth();
  const miId = session?.user.id ?? null;
  const checkins = useAsync(
    () => (miId ? repo.listCheckins(miId, DIAS_CHEQUEO) : Promise.resolve([] as DailyCheckin[])),
    [miId],
  );
  const semana = useTrial();
  const fase2 = usePhase(2);
  const [params, setParams] = useSearchParams();

  if (!session) return null;

  const cargando = checkins.status === 'loading' || semana.loading;
  const hayPlan = semana.trial !== null;

  const pestanas: Pestana<Seccion>[] = [
    { id: 'resumen', label: 'Resumen' },
    { id: 'registros', label: 'Mis registros' },
    ...(fase2 ? [{ id: 'plan' as const, label: 'Mi plan nutricional' }] : []),
  ];
  const pedida = params.get('seccion');
  const seccion: Seccion = pestanas.some((p) => p.id === pedida) ? (pedida as Seccion) : 'resumen';

  const elegir = (id: Seccion) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (id === 'resumen') next.delete('seccion');
      else next.set('seccion', id);
      return next;
    });

  return (
    <div className="pb-28">
      <div className="mx-auto max-w-6xl space-y-5">
        {cargando ? <Loading text="Cargando tu progreso…" /> : null}

        {!cargando ? (
          <Pestanas<Seccion> label="Secciones de tu progreso" pestanas={pestanas} value={seccion} onChange={elegir}>
            {seccion === 'resumen' ? (
              <div className="space-y-5">
                {semana.error ? <ErrorState message={semana.error} onRetry={semana.reload} /> : null}
                {!semana.error && !hayPlan ? (
                  <p className="rounded-2xl bg-white p-5 text-slate-600 shadow-xl shadow-navy-900/5">
                    Aún no tienes semana gratis. <Link to="/mi-plan/hoy" className="font-bold text-brand-blue hover:underline">Llena tu ficha</Link> y empieza para ver tu progreso.
                  </p>
                ) : null}
                {semana.trial ? <Resumen trial={semana.trial} checkins={checkins.status === 'ok' ? checkins.data : []} /> : null}
                {semana.trial ? <BarrasDias trial={semana.trial} /> : null}
                {checkins.status === 'ok' && checkins.data.length > 0 ? <Graficos checkins={checkins.data} /> : null}
              </div>
            ) : null}

            {seccion === 'registros' ? (
              <div className="space-y-5">
                {checkins.status === 'error' ? <ErrorState message={checkins.message} onRetry={checkins.reload} /> : null}
                {checkins.status === 'ok' && checkins.data.length === 0 ? (
                  <p className="rounded-2xl bg-white p-5 text-slate-600 shadow-xl shadow-navy-900/5">
                    Aún no tienes registros. <Link to="/mi-plan/hoy" className="font-bold text-brand-blue hover:underline">Dinos cómo te sientes en Hoy</Link>.
                  </p>
                ) : null}
                {checkins.status === 'ok' && checkins.data.length > 0 ? <Historial checkins={checkins.data} /> : null}
              </div>
            ) : null}

            {seccion === 'plan' ? (
              <section aria-labelledby="plan-nutri-titulo" className="space-y-2">
                <h2 id="plan-nutri-titulo" className="display text-xl text-navy-900">Tu plan con tu nutricionista</h2>
                <CalendarioTab />
              </section>
            ) : null}
          </Pestanas>
        ) : null}
      </div>
    </div>
  );
}
