/** Calendario para elegir el día de una cita: lunes primero; solo se pueden elegir los días entre `min` y `max`. */
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const DAY_MS = 86_400_000;

interface Props {
  /** 'AAAA-MM-DD' elegido, o '' si aún no hay. */
  value: string;
  /** Primer y último día que se pueden elegir ('AAAA-MM-DD'). */
  min: string;
  max: string;
  onChange: (iso: string) => void;
  error?: string;
  disabled?: boolean;
}

const mesDe = (iso: string) => iso.slice(0, 7);

function moverMes(clave: string, delta: number): string {
  const [y, m] = clave.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

function celdas(clave: string): { iso: string; delMes: boolean }[] {
  const [y, m] = clave.split('-').map(Number);
  const primero = Date.UTC(y, m - 1, 1);
  const desfase = (new Date(primero).getUTCDay() + 6) % 7;
  const diasMes = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const total = Math.ceil((desfase + diasMes) / 7) * 7;
  return Array.from({ length: total }, (_, i) => {
    const ms = primero + (i - desfase) * DAY_MS;
    return { iso: new Date(ms).toISOString().slice(0, 10), delMes: new Date(ms).getUTCMonth() === m - 1 };
  });
}

export function etiquetaDia(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} de ${MESES[m - 1]} de ${y}`;
}

export default function CalendarioCita({ value, min, max, onChange, error, disabled }: Props) {
  const [mes, setMes] = useState(() => mesDe(value || min));
  const [y, m] = mes.split('-').map(Number);
  const titulo = `${MESES[m - 1].charAt(0).toUpperCase()}${MESES[m - 1].slice(1)} ${y}`;
  const puedeAtras = mes > mesDe(min);
  const puedeAdelante = mes < mesDe(max);

  return (
    <fieldset className="space-y-3" aria-describedby={error ? 'calendario-cita-error' : undefined}>
      <legend className="text-xs font-extrabold uppercase tracking-[0.18em] text-slate-500">Día preferido</legend>
      <div className="flex items-center justify-between gap-2">
        <p className="font-extrabold text-navy-900" aria-live="polite">{titulo}</p>
        <div className="flex gap-1">
          <button type="button" aria-label="Mes anterior" disabled={!puedeAtras || disabled} onClick={() => setMes((x) => moverMes(x, -1))}
            className="flex h-10 w-10 items-center justify-center rounded-full text-navy-900 hover:bg-slate-100 disabled:opacity-30">
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" aria-label="Mes siguiente" disabled={!puedeAdelante || disabled} onClick={() => setMes((x) => moverMes(x, 1))}
            className="flex h-10 w-10 items-center justify-center rounded-full text-navy-900 hover:bg-slate-100 disabled:opacity-30">
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-slate-500">
        {DIAS.map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {celdas(mes).map((c) => {
          if (!c.delMes) return <span key={c.iso} aria-hidden="true" />;
          const elegible = c.iso >= min && c.iso <= max;
          const elegido = c.iso === value;
          return (
            <button
              key={c.iso}
              type="button"
              data-date={c.iso}
              aria-label={etiquetaDia(c.iso)}
              aria-pressed={elegido}
              disabled={!elegible || disabled}
              onClick={() => onChange(c.iso)}
              className={`mx-auto flex h-10 w-full max-w-10 items-center justify-center rounded-full text-sm font-semibold transition ${
                elegido ? 'bg-navy-900 text-white' : elegible ? 'text-navy-900 hover:bg-slate-100' : 'text-slate-300'
              }`}
            >
              {Number(c.iso.slice(8))}
            </button>
          );
        })}
      </div>
      {value ? <p className="text-sm font-semibold text-navy-900">Elegiste: {etiquetaDia(value)}</p> : null}
      {error ? <p id="calendario-cita-error" className="text-sm font-semibold text-red-700">{error}</p> : null}
    </fieldset>
  );
}
