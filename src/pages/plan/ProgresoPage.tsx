/** /mi-plan/progreso: secciones en pestañas (Resumen, Mis registros, Mi plan nutricional). La pestaña va en ?seccion=. */
import { Link, useSearchParams } from 'react-router';
import { CalendarCheck, ListChecks, Scale, Smile } from 'lucide-react';
import Pestanas, { type Pestana } from '../../components/ui/Pestanas';
import { LinkButton } from '../../components/ui/Button';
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

/** «21/11», sin año, para los ejes de los gráficos y las frases. */
function corto(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

function promedio(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function kgTexto(kg: number): string {
  return `${kg.toFixed(1).replace('.', ',')} kg`;
}

/** Frase del cambio de peso desde el primer pesaje; null si hay menos de dos pesos. */
function fraseCambioPeso(checkins: DailyCheckin[]): string | null {
  const pesos = checkins.filter((c) => c.weight_kg !== null);
  if (pesos.length < 2) return null;
  const primero = pesos[0];
  const delta = (pesos[pesos.length - 1].weight_kg as number) - (primero.weight_kg as number);
  const desde = corto(primero.checkin_date);
  if (Math.abs(delta) < 0.05) return `se mantiene desde el ${desde}`;
  return `${delta < 0 ? 'bajó' : 'subió'} ${kgTexto(Math.abs(delta))} desde el ${desde}`;
}

type Seccion = 'resumen' | 'registros' | 'plan';

/** Resumen en frases: días cumplidos, actividades, ánimo promedio y, con dos pesos o más, el cambio de peso. */
function Resumen({ trial, checkins }: { trial: Trial; checkins: DailyCheckin[] }) {
  const animo = promedio(checkins.map((c) => c.mood));
  const redondo = animo === null ? null : Math.round(animo);
  const totalDias = trial.days.length;
  const completados = trial.days.filter((d) => d.completed_at).length;
  const actividadesTotal = trial.days.reduce((s, d) => s + d.items_total, 0);
  const actividadesHechas = trial.days.reduce((s, d) => s + d.items_done, 0);
  const peso = fraseCambioPeso(checkins);
  const porcentajeDias = totalDias === 0 ? 0 : Math.round((completados / totalDias) * 100);

  const linea = 'flex items-start gap-3 text-base text-navy-900';
  const icono = 'mt-0.5 h-5 w-5 shrink-0 text-brand-blue';

  return (
    <section aria-label="Resumen de tu semana" className="rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5">
      <ul className="space-y-4">
        <li className={linea}>
          <CalendarCheck className={icono} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p>
              Cumpliste <strong className="display text-lg">{completados} de {totalDias}</strong> días
            </p>
            <div
              role="progressbar"
              aria-label="Días cumplidos de tu semana"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={porcentajeDias}
              className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100"
            >
              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${porcentajeDias}%` }} />
            </div>
          </div>
        </li>
        {actividadesTotal > 0 ? (
          <li className={linea}>
            <ListChecks className={icono} aria-hidden="true" />
            <p>
              Hiciste <strong className="display text-lg">{actividadesHechas} de {actividadesTotal}</strong> actividades
            </p>
          </li>
        ) : null}
        <li className={linea}>
          <Smile className={icono} aria-hidden="true" />
          <p>
            {redondo === null ? (
              'Aún no tienes registros de cómo te sientes.'
            ) : (
              <>
                Casi siempre te sentiste{' '}
                <strong className="display text-lg">
                  <span aria-hidden="true">{EMOJI_ANIMO[redondo]}</span> {NOMBRE_ANIMO[redondo]}
                </strong>
              </>
            )}
          </p>
        </li>
        {peso ? (
          <li className={linea}>
            <Scale className={icono} aria-hidden="true" />
            <p>
              Tu peso: <strong className="display text-lg">{peso}</strong>
            </p>
          </li>
        ) : null}
      </ul>
    </section>
  );
}

/** Los 7 días de la semana gratis: ✓ cumplido, ◐ a medias, ○ pendiente. Solo se muestran; Hoy elige el día según el plan. */
function SemanaDias({ trial }: { trial: Trial }) {
  return (
    <section aria-labelledby="dias-semana" className="rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5">
      <h2 id="dias-semana" className="text-sm font-bold text-slate-500">Tus días</h2>
      <ol className="mt-3 grid grid-cols-7 gap-1">
        {trial.days.map((d) => {
          const estado = d.completed_at ? 'cumplido' : d.items_done > 0 ? 'a medias' : 'pendiente';
          const simbolo = d.completed_at ? '✓' : d.items_done > 0 ? '◐' : '○';
          const clases =
            d.completed_at
              ? 'border-emerald-500 bg-emerald-500 text-white'
              : d.items_done > 0
                ? 'border-brand-orange bg-brand-orange/20 text-navy-900'
                : 'border-slate-300 bg-white text-slate-400';
          return (
            <li key={d.day_number} className="flex flex-col items-center gap-1">
              <span
                aria-hidden="true"
                className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-base font-bold ${clases}`}
              >
                {simbolo}
              </span>
              <span className="text-xs font-bold text-navy-900">Día {d.day_number}</span>
              <span className="sr-only">{estado}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-sm text-slate-600">✓ cumplido · ◐ a medias · ○ pendiente</p>
    </section>
  );
}

/** Registros como lista: fecha, ánimo, peso y nota. Sin tabla, así no hay scroll horizontal en celular. */
function Historial({ checkins }: { checkins: DailyCheckin[] }) {
  return (
    <section aria-label="Tus registros diarios" className="rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5">
      <p className="text-sm text-slate-600">
        Para anotar cómo te sientes o tu peso, ve a{' '}
        <Link to="/mi-plan/hoy" className="font-bold text-brand-blue hover:underline">Hoy</Link>.
      </p>
      <ul aria-label="Tus registros diarios" className="mt-3 divide-y divide-slate-100">
        {[...checkins].reverse().map((c) => (
          <li key={c.id} className="py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="font-semibold text-navy-900">{formatDate(c.checkin_date)}</p>
              <p className="text-sm text-slate-700">
                <span aria-hidden="true">{EMOJI_ANIMO[c.mood] ?? ''}</span>{' '}
                <span>{NOMBRE_ANIMO[c.mood] ?? ''}</span>
                {c.weight_kg !== null ? <span> · {kgTexto(c.weight_kg)}</span> : null}
              </p>
            </div>
            {c.note ? <p className="mt-1 break-words text-sm text-slate-600">{c.note}</p> : null}
          </li>
        ))}
      </ul>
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
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <MiniLineChart title="Cómo te has sentido" unit="de 5" points={puntos((c) => c.mood)} min={1} max={5} />
      </div>
      {pesos.length >= 2 ? (
        <div className="md:col-span-2">
          <MiniLineChart title="Tu peso" unit="kg" points={puntos((c) => c.weight_kg)} min={pesoMin} max={pesoMax} decimals={1} />
        </div>
      ) : null}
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
                  <section aria-labelledby="sin-semana" className="rounded-[1.75rem] bg-white p-5 shadow-xl shadow-navy-900/5">
                    <h2 id="sin-semana" className="display text-xl text-navy-900">Aún no empiezas</h2>
                    <p className="mt-2 text-slate-600">Cuando empieces tu semana gratis, aquí verás tu progreso.</p>
                    <div className="mt-4">
                      <LinkButton to="/mi-plan/hoy" variant="primary">Empezar mi semana</LinkButton>
                    </div>
                  </section>
                ) : null}
                {semana.trial ? <Resumen trial={semana.trial} checkins={checkins.status === 'ok' ? checkins.data : []} /> : null}
                {semana.trial ? <SemanaDias trial={semana.trial} /> : null}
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
