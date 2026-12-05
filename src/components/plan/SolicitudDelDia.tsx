/** Bloque de la Agenda «Pedir a un profesional para este día»: elige el profesional, escribe y pulsa «Solicitar». */
import { useId, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { repo, type CareRequest, type CitaFranja, type CitaModo } from '../../data';
import { usePhase } from '../../auth/SettingsContext';
import { addDays } from '../../lib/dates';
import { useAsync } from '../profile/useAsync';
import { Button, LinkButton } from '../ui/Button';
import { SelectField, TextArea } from '../ui/Field';
import { ErrorState, Loading, errorMessage } from '../ui/States';
import { fechaLarga, todayGuayaquil } from './fechasPlan';

const MIN_MENSAJE = 10;
const MAX_MENSAJE = 1000;

interface Props {
  /** Día elegido en la Agenda, como 'AAAA-MM-DD'. */
  dia: string;
}

/** Profesional elegible. `hilo`: mi nutricionista (escribo en nuestro chat); `nutri`: pedir un nutricionista; `psico`: pedir una cita. */
export type Opcion =
  | { tipo: 'hilo'; valor: string; careId: string; nombre: string }
  | { tipo: 'nutri'; valor: string; id: string; nombre: string }
  | { tipo: 'psico'; valor: string; id: string; nombre: string };

/** Con nutricionista: la solicitud aceptada, o la abierta ya dirigida a alguien. */
function tieneNutricionista(s: CareRequest | null): s is CareRequest {
  return !!s && (s.status === 'aceptada' || (s.status === 'abierta' && s.nutritionist_id !== null));
}

export default function SolicitudDelDia({ dia }: Props) {
  const titleId = useId();
  const fase3 = usePhase(3);
  // Una cita con psicólogo se pide desde mañana (igual que en «Pedir cita»).
  const citaPosible = fase3 && dia >= addDays(todayGuayaquil(), 1);

  const opciones = useAsync<Opcion[]>(async () => {
    const [care, nutris, psicos] = await Promise.all([
      repo.getMyCareRequest(),
      repo.listNutritionists(),
      citaPosible ? repo.listPsychologists() : Promise.resolve([]),
    ]);
    const lista: Opcion[] = [];
    if (tieneNutricionista(care)) {
      const nombre = care.nutritionist_name ?? nutris.find((n) => n.id === care.nutritionist_id)?.full_name ?? 'Tu nutricionista';
      lista.push({ tipo: 'hilo', valor: `hilo:${care.id}`, careId: care.id, nombre });
    } else {
      for (const n of nutris) lista.push({ tipo: 'nutri', valor: `nutri:${n.id}`, id: n.id, nombre: n.full_name });
    }
    for (const p of psicos) lista.push({ tipo: 'psico', valor: `psico:${p.id}`, id: p.id, nombre: p.full_name });
    return lista;
  }, [citaPosible]);

  return (
    <section aria-labelledby={titleId} className="mt-8 space-y-5 border-t border-slate-200 pt-6">
      <h3 id={titleId} className="display text-xl text-navy-900">Pedir a un profesional para este día</h3>

      {opciones.status === 'loading' ? <Loading text="Cargando profesionales…" /> : null}
      {opciones.status === 'error' ? <ErrorState message={opciones.message} onRetry={opciones.reload} /> : null}
      {opciones.status === 'ok' && opciones.data.length === 0 ? (
        <p className="rounded-2xl bg-slate-100 p-5 text-slate-700">Aún no hay profesionales disponibles para elegir.</p>
      ) : null}
      {opciones.status === 'ok' && opciones.data.length > 0 ? <Formulario dia={dia} opciones={opciones.data} /> : null}

      <p>
        <LinkButton to="/solicitudes" variant="secondary">Ver mis solicitudes</LinkButton>
      </p>
    </section>
  );
}

function etiqueta(o: Opcion): string {
  if (o.tipo === 'hilo') return `${o.nombre} · tu nutricionista`;
  if (o.tipo === 'nutri') return `${o.nombre} · Nutricionista`;
  return `${o.nombre} · Psicólogo`;
}

function Formulario({ dia, opciones }: { dia: string; opciones: Opcion[] }) {
  const navigate = useNavigate();
  const [valor, setValor] = useState(opciones.length === 1 ? opciones[0].valor : '');
  const [texto, setTexto] = useState('');
  const [franja, setFranja] = useState<CitaFranja>('manana');
  const [modo, setModo] = useState<CitaModo>('online');
  const [errores, setErrores] = useState<{ profesional?: string; mensaje?: string }>({});
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const elegido = opciones.find((o) => o.valor === valor) ?? null;

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    const mensaje = texto.trim();
    const nuevos: { profesional?: string; mensaje?: string } = {};
    if (!elegido) nuevos.profesional = 'Elige un profesional.';
    if (mensaje.length < MIN_MENSAJE || mensaje.length > MAX_MENSAJE) {
      nuevos.mensaje = `Escribe entre ${MIN_MENSAJE} y ${MAX_MENSAJE} caracteres.`;
    }
    setErrores(nuevos);
    if (!elegido || nuevos.mensaje) return;
    setEnviando(true);
    setErrorEnvio(null);
    const conFecha = `Para el ${fechaLarga(dia)}: ${mensaje}`;
    try {
      if (elegido.tipo === 'hilo') {
        await repo.sendCareMessage(elegido.careId, conFecha);
        navigate(`/solicitudes/${elegido.careId}`);
      } else if (elegido.tipo === 'nutri') {
        const id = await repo.requestNutritionist(elegido.id, conFecha);
        navigate(`/solicitudes/${id}`);
      } else {
        const cita = await repo.requestAppointment({
          professionalId: elegido.id,
          kind: 'psicologia',
          date: dia,
          slot: franja,
          mode: modo,
          message: mensaje,
        });
        navigate(`/citas/${cita.id}`);
      }
    } catch (error) {
      setErrorEnvio(errorMessage(error));
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-5">
      <SelectField
        label="Profesional"
        value={valor}
        onChange={(e) => { setValor(e.target.value); setErrores((x) => ({ ...x, profesional: undefined })); }}
        error={errores.profesional}
        disabled={enviando}
      >
        <option value="" disabled>Elige un profesional</option>
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>{etiqueta(o)}</option>
        ))}
      </SelectField>

      {elegido?.tipo === 'psico' ? (
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField label="Franja" value={franja} onChange={(e) => setFranja(e.target.value as CitaFranja)} disabled={enviando}>
            <option value="manana">Mañana (8:00–12:00)</option>
            <option value="tarde">Tarde (14:00–18:00)</option>
          </SelectField>
          <SelectField label="Modalidad" value={modo} onChange={(e) => setModo(e.target.value as CitaModo)} disabled={enviando}>
            <option value="online">En línea</option>
            <option value="presencial">Presencial</option>
          </SelectField>
        </div>
      ) : null}

      <TextArea
        label="Mensaje"
        rows={4}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        error={errores.mensaje}
        hint={elegido?.tipo === 'psico' ? 'Cuéntale brevemente el motivo. La cita usa una consulta de tu plan.' : 'Cuéntale qué necesitas para este día.'}
        disabled={enviando}
      />

      {errorEnvio ? (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{errorEnvio}</p>
      ) : null}

      <Button type="submit" variant="primary" disabled={enviando}>
        {enviando ? 'Enviando…' : 'Solicitar'}
      </Button>
    </form>
  );
}
