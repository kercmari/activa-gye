/** Botón que pide el enlace firmado (10 minutos) del comprobante y lo abre en una pestaña nueva. */
import { useState } from 'react';
import { repo } from '../../data';
import { Button } from '../ui/Button';

export default function VerComprobante({ path }: { path: string }) {
  const [estado, setEstado] = useState<'listo' | 'abriendo' | 'error'>('listo');

  const abrir = async () => {
    setEstado('abriendo');
    try {
      const url = await repo.getReceiptUrl(path);
      window.open(url, '_blank', 'noopener,noreferrer');
      setEstado('listo');
    } catch {
      setEstado('error');
    }
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <Button variant="secondary" onClick={() => void abrir()} disabled={estado === 'abriendo'}>
        {estado === 'abriendo' ? 'Abriendo…' : 'Ver comprobante'}
      </Button>
      {estado === 'error' ? (
        <p role="alert" className="text-sm font-semibold text-red-600">
          No pudimos abrir el comprobante.{' '}
          <button type="button" onClick={() => void abrir()} className="font-bold text-brand-blue underline">Reintentar</button>
        </p>
      ) : null}
    </div>
  );
}
