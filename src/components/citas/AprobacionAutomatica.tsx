import { useState, type FormEvent } from 'react';
import { repo, type AutoApproval } from '../../data';
import { useAuth } from '../../auth/AuthContext';
import { useAsync } from '../profile/useAsync';
import { Button } from '../ui/Button';
import { TextArea } from '../ui/Field';
import { ErrorState, Loading, errorMessage } from '../ui/States';

export const RESPUESTA_POR_DEFECTO =
  '¡Hola! Tu cita quedó confirmada para el día que elegiste. Si necesitas cambiarla, escríbeme por aquí.';

const MIN = 3;
const MAX = 500;

/** Valida el texto: con el interruptor encendido es obligatorio; siempre debe tener de 3 a 500 caracteres si hay texto. */
export function validarRespuesta(on: boolean, texto: string): string | null {
  const t = texto.trim();
  if (on && t.length === 0) return `Escribe la respuesta automática (de ${MIN} a ${MAX} caracteres).`;
  if (t.length > 0 && (t.length < MIN || t.length > MAX)) return `La respuesta debe tener de ${MIN} a ${MAX} caracteres.`;
  return null;
}

function Form({ inicial, esNutricionista }: { inicial: AutoApproval; esNutricionista: boolean }) {
  const [on, setOn] = useState(inicial.on);
  const [reply, setReply] = useState(inicial.reply ?? RESPUESTA_POR_DEFECTO);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const fieldError = validarRespuesta(on, reply);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (fieldError) {
      setError(null);
      setSaved(false);
      return;
    }
    const texto = reply.trim() || null;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await repo.setMyAutoApproval(on, texto);
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <span id="auto-on-label" className="font-extrabold text-navy-900">Aprobar automáticamente las solicitudes nuevas</span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="auto-on-label"
          onClick={() => {
            setOn((v) => !v);
            setSaved(false);
          }}
          className={`relative h-7 w-12 shrink-0 rounded-full p-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange ${on ? 'bg-brand-orange' : 'bg-slate-300'}`}
        >
          <span
            aria-hidden="true"
            className={`absolute left-0 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-[22px]' : 'translate-x-0.5'}`}
          />
        </button>
      </div>

      <TextArea
        id="auto-reply"
        label="Respuesta automática"
        rows={4}
        maxLength={MAX + 50}
        value={reply}
        onChange={(e) => {
          setReply(e.target.value);
          setSaved(false);
        }}
        error={fieldError ?? undefined}
        hint={`${reply.trim().length} de ${MAX} caracteres`}
      />

      <p className="text-sm text-slate-600">
        Las solicitudes nuevas se aprueban al instante con este mensaje. Puedes desactivarlo cuando quieras.
      </p>
      {esNutricionista ? (
        <p className="text-sm text-slate-600">También acepta sola las solicitudes de pacientes que te elijan, si tienes cupo.</p>
      ) : null}
      <p className="text-xs text-slate-500">Solo afecta a las solicitudes nuevas. Las pendientes se responden a mano.</p>

      {error ? (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{error}</p>
      ) : null}
      {saved ? (
        <p role="status" className="rounded-2xl bg-green-50 px-4 py-3 text-sm font-bold text-green-700">
          {on ? 'Guardado. Las solicitudes nuevas se aprobarán automáticamente.' : 'Guardado. La aprobación automática está desactivada.'}
        </p>
      ) : null}

      <div>
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar'}
        </Button>
      </div>
    </form>
  );
}

/** Sección «Aprobación automática» del panel del profesional (psicólogo y nutricionista). */
export default function AprobacionAutomatica() {
  const state = useAsync<AutoApproval>(() => repo.getMyAutoApproval(), []);
  const { session } = useAuth();
  const esNutricionista = session?.profile.role === 'nutricionista';

  let body;
  if (state.status === 'loading') body = <Loading text="Cargando la aprobación automática…" />;
  else if (state.status === 'error') body = <ErrorState message={state.message} onRetry={state.reload} />;
  else body = <Form inicial={state.data} esNutricionista={esNutricionista} />;

  return (
    <section aria-labelledby="aprobacion-automatica" className="rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5 md:p-8">
      <h2 id="aprobacion-automatica" className="display text-2xl text-navy-900">Aprobación automática</h2>
      <div className="mt-6">{body}</div>
    </section>
  );
}
