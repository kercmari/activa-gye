/** Formulario del comprobante: solo el archivo (foto o PDF, hasta 5 MB). Valida, lo sube y lo informa. */
import { useId, useState, type FormEvent } from 'react';
import { repo } from '../../data';
import type { Invoice } from '../../data/types';
import { validarComprobante } from '../../lib/comprobante';
import { Button } from '../ui/Button';
import { errorMessage } from '../ui/States';

const MENSAJE_ARCHIVO: Record<'COMPROBANTE_TIPO' | 'COMPROBANTE_GRANDE', string> = {
  COMPROBANTE_TIPO: 'El comprobante debe ser una foto JPG, PNG o WEBP, o un PDF.',
  COMPROBANTE_GRANDE: 'El comprobante no puede pesar más de 5 MB.',
};

export default function ComprobanteForm({ invoice, onSent }: { invoice: Invoice; onSent: (inv: Invoice) => void }) {
  const fileId = useId();
  const [archivo, setArchivo] = useState<File | null>(null);
  const [archivoError, setArchivoError] = useState<string | null>(null);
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
    setArchivoError(null);
    setEnviando(true);
    try {
      const path = await repo.uploadReceipt(invoice.id, archivo);
      await repo.reportSubscriptionReceipt(invoice.id, path);
      onSent({ ...invoice, status: 'reportada', payment_reference: null, receipt_path: path, reported_at: new Date().toISOString() });
    } catch (e) {
      setEnvioError(errorMessage(e));
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-2">
      <label htmlFor={fileId} className="block text-sm font-extrabold text-navy-900">
        Foto o PDF del comprobante
      </label>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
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
          aria-describedby={archivoError ? `${fileId}-error` : `${fileId}-ayuda`}
          className="block w-full min-w-0 flex-1 text-sm text-slate-700 file:mr-3 file:rounded-xl file:border-0 file:bg-brand-blue/10 file:px-4 file:py-2 file:font-bold file:text-navy-900"
        />
        <Button type="submit" variant="primary" disabled={enviando} className="w-full sm:w-auto">
          {enviando ? 'Enviando…' : envioError ? 'Reintentar' : 'Enviar comprobante'}
        </Button>
      </div>
      {archivoError ? (
        <p id={`${fileId}-error`} className="text-sm font-semibold text-red-600">{archivoError}</p>
      ) : (
        <p id={`${fileId}-ayuda`} className="text-xs text-slate-500">Foto o PDF, hasta 5 MB.</p>
      )}
      {envioError ? (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{envioError}</p>
      ) : null}
    </form>
  );
}
