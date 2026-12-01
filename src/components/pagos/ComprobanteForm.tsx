/** Formulario del comprobante: archivo (foto o PDF, hasta 5 MB) y número. Valida, sube el archivo y luego informa el número. */
import { useId, useState, type FormEvent } from 'react';
import { repo } from '../../data';
import type { Invoice } from '../../data/types';
import { validarComprobante } from '../../lib/comprobante';
import { Button } from '../ui/Button';
import { TextField } from '../ui/Field';
import { errorMessage } from '../ui/States';

const REF_MIN = 4;
const REF_MAX = 100;

const MENSAJE_ARCHIVO: Record<'COMPROBANTE_TIPO' | 'COMPROBANTE_GRANDE', string> = {
  COMPROBANTE_TIPO: 'El comprobante debe ser una foto JPG, PNG o WEBP, o un PDF.',
  COMPROBANTE_GRANDE: 'El comprobante no puede pesar más de 5 MB.',
};

export default function ComprobanteForm({ invoice, onSent }: { invoice: Invoice; onSent: (inv: Invoice) => void }) {
  const fileId = useId();
  const [archivo, setArchivo] = useState<File | null>(null);
  const [referencia, setReferencia] = useState('');
  const [archivoError, setArchivoError] = useState<string | null>(null);
  const [numeroError, setNumeroError] = useState<string | null>(null);
  const [envioError, setEnvioError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEnvioError(null);
    if (!archivo) {
      setArchivoError('Elige la foto o el PDF del comprobante.');
      return;
    }
    const fallo = validarComprobante(archivo);
    if (fallo) {
      setArchivoError(MENSAJE_ARCHIVO[fallo]);
      return;
    }
    const ref = referencia.trim();
    if (ref.length < REF_MIN || ref.length > REF_MAX) {
      setArchivoError(null);
      setNumeroError(`El número de comprobante debe tener entre ${REF_MIN} y ${REF_MAX} caracteres.`);
      return;
    }
    setArchivoError(null);
    setNumeroError(null);
    setEnviando(true);
    try {
      const path = await repo.uploadReceipt(invoice.id, archivo);
      await repo.reportSubscriptionReceipt(invoice.id, ref, path);
      onSent({ ...invoice, status: 'reportada', payment_reference: ref, receipt_path: path, reported_at: new Date().toISOString() });
    } catch (e) {
      setEnvioError(errorMessage(e));
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4 border-t border-slate-200 pt-5">
      <div>
        <label htmlFor={fileId} className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.2em] text-slate-500">
          Foto o PDF del comprobante
        </label>
        <input
          id={fileId}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          disabled={enviando}
          onChange={(e) => {
            setArchivo(e.target.files?.[0] ?? null);
            setArchivoError(null);
          }}
          aria-invalid={archivoError ? true : undefined}
          aria-describedby={archivoError ? `${fileId}-error` : undefined}
          className="block w-full max-w-full text-sm text-slate-700 file:mr-3 file:rounded-xl file:border-0 file:bg-brand-blue/10 file:px-4 file:py-2 file:font-bold file:text-navy-900"
        />
        <p className="mt-1.5 text-sm text-slate-500">JPG, PNG, WEBP o PDF, hasta 5 MB.</p>
        {archivoError ? (
          <p id={`${fileId}-error`} className="mt-1.5 text-sm font-semibold text-red-600">{archivoError}</p>
        ) : null}
      </div>

      <TextField
        label="Número de comprobante"
        value={referencia}
        onChange={(e) => setReferencia(e.target.value)}
        error={numeroError ?? undefined}
        disabled={enviando}
        autoComplete="off"
      />

      {envioError ? (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{envioError}</p>
      ) : null}

      <Button type="submit" variant="primary" disabled={enviando} className="w-full md:w-auto">
        {enviando ? 'Enviando…' : envioError ? 'Reintentar' : 'Enviar comprobante'}
      </Button>
    </form>
  );
}
