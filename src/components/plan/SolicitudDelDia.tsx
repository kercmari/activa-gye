/** Bloque de la Agenda «Pedir a tu nutricionista para este día»: escribe al nutricionista de tu solicitud o elige uno. */
import { useId, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { repo, type CareRequest } from '../../data';
import { useAsync } from '../profile/useAsync';
import VitrinaNutricionistas from '../nutricion-solicitud/VitrinaNutricionistas';
import { Button, LinkButton } from '../ui/Button';
import { TextArea } from '../ui/Field';
import { ErrorState, Loading, errorMessage } from '../ui/States';
import { fechaLarga } from './fechasPlan';

const MIN_MENSAJE = 10;
const MAX_MENSAJE = 1000;

interface Props {
  /** Día elegido en la Agenda, como 'AAAA-MM-DD'. */
  dia: string;
}

/** Con nutricionista: la solicitud aceptada, o la abierta ya dirigida a alguien. */
function tieneNutricionista(s: CareRequest): boolean {
  return s.status === 'aceptada' || (s.status === 'abierta' && s.nutritionist_id !== null);
}

export default function SolicitudDelDia({ dia }: Props) {
  const titleId = useId();
  const care = useAsync(() => repo.getMyCareRequest(), []);

  return (
    <section aria-labelledby={titleId} className="mt-8 space-y-5 border-t border-slate-200 pt-6">
      <h3 id={titleId} className="display text-xl text-navy-900">Pedir a tu nutricionista para este día</h3>

      {care.status === 'loading' ? <Loading text="Cargando tu solicitud…" /> : null}
      {care.status === 'error' ? <ErrorState message={care.message} onRetry={care.reload} /> : null}
      {care.status === 'ok' ? (
        care.data && tieneNutricionista(care.data) ? (
          <FormularioNutricionista solicitud={care.data} dia={dia} />
        ) : (
          <ElegirNutricionista dia={dia} />
        )
      ) : null}

      <p>
        <LinkButton to="/solicitudes" variant="secondary">Ver mis solicitudes</LinkButton>
      </p>
    </section>
  );
}

function FormularioNutricionista({ solicitud, dia }: { solicitud: CareRequest; dia: string }) {
  const navigate = useNavigate();
  const [texto, setTexto] = useState('');
  const [errorCampo, setErrorCampo] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    const mensaje = texto.trim();
    if (mensaje.length < MIN_MENSAJE || mensaje.length > MAX_MENSAJE) {
      setErrorCampo(`Escribe entre ${MIN_MENSAJE} y ${MAX_MENSAJE} caracteres.`);
      return;
    }
    setErrorCampo(null);
    setEnviando(true);
    setErrorEnvio(null);
    try {
      await repo.sendCareMessage(solicitud.id, `Para el ${fechaLarga(dia)}: ${mensaje}`);
      navigate(`/solicitudes/${solicitud.id}`);
    } catch (error) {
      setErrorEnvio(errorMessage(error));
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-5">
      <TextArea
        label="Mensaje para tu nutricionista"
        rows={4}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        error={errorCampo ?? undefined}
        hint="Cuéntale qué necesitas para este día."
        disabled={enviando}
      />

      {errorEnvio ? (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{errorEnvio}</p>
      ) : null}

      <Button type="submit" variant="primary" disabled={enviando}>
        {enviando ? 'Enviando…' : 'Enviar solicitud'}
      </Button>
    </form>
  );
}

function ElegirNutricionista({ dia }: { dia: string }) {
  const [elegiendo, setElegiendo] = useState(false);

  return (
    <div className="space-y-5">
      {elegiendo ? null : (
        <>
          <p className="text-slate-600">Elige a tu nutricionista y cuéntale qué necesitas para este día.</p>
          <Button variant="primary" onClick={() => setElegiendo(true)}>Elegir nutricionista</Button>
        </>
      )}
      {elegiendo ? <VitrinaNutricionistas mensajeInicial={`Para el ${fechaLarga(dia)}: `} /> : null}
    </div>
  );
}
