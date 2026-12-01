import { useState } from 'react';
import { repo } from '../../data';
import { Button } from '../ui/Button';
import { errorMessage } from '../ui/States';

/** Botón «Ver comprobante»: pide un enlace firmado (10 minutos) y lo abre en una pestaña nueva. */
export default function VerComprobanteAdmin({ path }: { path: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ver = async () => {
    setBusy(true);
    setError(null);
    try {
      const url = await repo.getReceiptUrl(path);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-w-0">
      <Button variant="secondary" disabled={busy} onClick={() => void ver()}>
        Ver comprobante
      </Button>
      {error ? (
        <p role="alert" className="mt-2 text-sm font-semibold text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
