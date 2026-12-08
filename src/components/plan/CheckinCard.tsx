import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { repo, type CheckinInput, type DailyCheckin } from '../../data';
import { Button } from '../ui/Button';
import { TextArea, TextField } from '../ui/Field';
import { errorMessage } from '../ui/States';

const MOODS = [
  { value: 1, emoji: '😣', label: 'Muy mal' },
  { value: 2, emoji: '😕', label: 'Mal' },
  { value: 3, emoji: '😐', label: 'Regular' },
  { value: 4, emoji: '🙂', label: 'Bien' },
  { value: 5, emoji: '😄', label: 'Muy bien' },
] as const;

export interface CheckinCardProps {
  /** Registro de hoy (null si aún no hay). */
  checkin: DailyCheckin | null;
  /** Se llama con el registro guardado. */
  onSaved: (checkin: DailyCheckin) => void;
}

/**
 * «¿Cómo te sientes hoy?»: un toque en una carita guarda el registro de hoy.
 * Peso y nota son opcionales, detrás de «Agregar peso o nota». Ya no se piden vasos de agua
 * (se conserva el valor que hubiera, o null). Raíz con id `registro-de-hoy` para el enlace del aviso.
 */
export function CheckinCard({ checkin, onSaved }: CheckinCardProps) {
  const [cambiando, setCambiando] = useState(false);
  const [extras, setExtras] = useState(false);
  const [weight, setWeight] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const guardar = async (input: CheckinInput): Promise<boolean> => {
    setSaving(true);
    setError(null);
    try {
      onSaved(await repo.saveTodayCheckin(input));
      // La vista cambia y el botón tocado desaparece: el foco vuelve a la tarjeta para no perder el lugar.
      requestAnimationFrame(() => document.getElementById('registro-de-hoy')?.focus());
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const elegirAnimo = async (mood: number) => {
    const ok = await guardar({
      mood,
      weight_kg: checkin?.weight_kg ?? null,
      water_glasses: checkin?.water_glasses ?? null,
      note: checkin?.note ?? null,
    });
    if (ok) setCambiando(false);
  };

  const abrirExtras = () => {
    setWeight(checkin?.weight_kg != null ? String(checkin.weight_kg).replace('.', ',') : '');
    setNote(checkin?.note ?? '');
    setError(null);
    setExtras(true);
  };

  const guardarExtras = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!checkin) return;
    const trimmed = weight.trim().replace(',', '.');
    const weightKg = trimmed === '' ? null : Number(trimmed);
    if (weightKg !== null && (!Number.isFinite(weightKg) || weightKg < 25 || weightKg > 300)) {
      setError('Revisa el peso: entre 25 y 300 kg.');
      return;
    }
    const ok = await guardar({
      mood: checkin.mood,
      weight_kg: weightKg,
      water_glasses: checkin.water_glasses ?? null,
      note: note.trim() === '' ? null : note.trim(),
    });
    if (ok) setExtras(false);
  };

  const alerta = error ? (
    <p role="alert" className="mt-3 text-sm font-semibold text-red-700">
      {error}
    </p>
  ) : null;

  if (!checkin || cambiando) {
    return (
      <section id="registro-de-hoy" tabIndex={-1} aria-labelledby="checkin-titulo" aria-busy={saving} className="rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
        <h2 id="checkin-titulo" className="display text-2xl text-navy-900">¿Cómo te sientes hoy?</h2>
        <div className="mt-4 grid grid-cols-5 gap-2">
          {MOODS.map((m) => {
            const selected = checkin?.mood === m.value;
            return (
              <button
                key={m.value}
                type="button"
                aria-pressed={selected}
                aria-label={`${m.value} de 5, ${m.label}`}
                disabled={saving}
                onClick={() => void elegirAnimo(m.value)}
                className={`flex min-h-16 flex-col items-center justify-center rounded-2xl border-2 text-2xl transition-colors disabled:opacity-60 ${
                  selected ? 'border-brand-orange bg-brand-orange/10' : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <span aria-hidden="true">{m.emoji}</span>
                <span className="mt-1 text-[0.65rem] font-bold text-slate-500">{m.label}</span>
              </button>
            );
          })}
        </div>
        {saving ? <p aria-live="polite" className="mt-3 text-sm text-slate-500">Guardando…</p> : null}
        {alerta}
        {checkin ? (
          <div className="mt-4">
            <Button variant="ghost" onClick={() => setCambiando(false)} disabled={saving}>Cancelar</Button>
          </div>
        ) : null}
      </section>
    );
  }

  const animo = MOODS.find((m) => m.value === checkin.mood);
  const resumenExtras = [
    checkin.weight_kg != null ? `${String(checkin.weight_kg).replace('.', ',')} kg` : null,
    checkin.note ?? null,
  ].filter((t): t is string => t !== null);

  return (
    <section id="registro-de-hoy" tabIndex={-1} aria-labelledby="checkin-titulo" className="rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="checkin-titulo" className="flex items-center gap-2 text-lg font-extrabold text-navy-900">
          <Check aria-hidden="true" className="h-5 w-5 shrink-0 text-green-700" />
          <span>
            Hoy te sientes {animo ? <><span aria-hidden="true">{animo.emoji}</span> {animo.label}</> : `${checkin.mood} de 5`}
          </span>
        </h2>
        <Button variant="secondary" onClick={() => { setError(null); setExtras(false); setCambiando(true); }}>Cambiar</Button>
      </div>
      {resumenExtras.length > 0 && !extras ? <p className="mt-2 text-sm text-slate-600">{resumenExtras.join(' · ')}</p> : null}

      {extras ? (
        <form onSubmit={(e) => void guardarExtras(e)} noValidate className="mt-4 space-y-4">
          <TextField
            label="Peso (kg)"
            inputMode="decimal"
            placeholder="Ej. 64,5"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
          <TextArea label="Nota" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          {alerta}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={saving}>{saving ? 'Guardando…' : 'Guardar'}</Button>
            <Button variant="ghost" onClick={() => setExtras(false)} disabled={saving}>Cancelar</Button>
          </div>
        </form>
      ) : (
        <>
          <button type="button" onClick={abrirExtras} className="mt-3 min-h-11 text-sm font-bold text-brand-blue hover:underline">
            {resumenExtras.length > 0 ? 'Cambiar peso o nota' : 'Agregar peso o nota'}
          </button>
          {alerta}
        </>
      )}
    </section>
  );
}

export default CheckinCard;
