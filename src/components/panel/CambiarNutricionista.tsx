import { useState } from 'react';
import { repo } from '../../data';
import { useAsync } from '../profile/useAsync';
import ConfirmDialog from '../profile/ConfirmDialog';
import ElegirNutricionista from '../pagos/ElegirNutricionista';
import { Button } from '../ui/Button';
import { errorMessage } from '../ui/States';

interface Props {
  /** Nutricionista actual (null = sin nutricionista elegida). */
  actual: string | null;
  /** Se llama tras un cambio exitoso, para recargar la pestaña. */
  onCambiado: () => void;
}

/** Con suscripción activa: elegir (o cambiar) de nutricionista. El cambio es inmediato. */
export default function CambiarNutricionista({ actual, onCambiado }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [elegido, setElegido] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Solo para poner el nombre en el diálogo; ElegirNutricionista muestra su propia carga y error.
  const lista = useAsync(() => (abierto ? repo.listAvailableNutritionists() : Promise.resolve([])), [abierto]);
  const nombre = lista.status === 'ok' ? lista.data.find((n) => n.id === elegido)?.full_name : undefined;

  const cerrar = () => {
    setAbierto(false);
    setElegido(null);
    setError(null);
  };

  const cambiar = async () => {
    if (!elegido) return;
    setBusy(true);
    setError(null);
    try {
      await repo.changeMyNutritionist(elegido);
      setConfirmando(false);
      cerrar();
      onCambiado();
    } catch (e) {
      setError(errorMessage(e));
      setConfirmando(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Cambiar de nutricionista" className="mb-6 rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5 md:p-8">
      <Button variant="primary" onClick={() => (abierto ? cerrar() : setAbierto(true))} aria-expanded={abierto}>
        {actual ? 'Cambiar de nutricionista' : 'Elegir mi nutricionista'}
      </Button>

      {abierto ? (
        <div className="mt-6 space-y-6">
          <ElegirNutricionista value={elegido} onChange={setElegido} sinVitgo excluir={actual ?? undefined} />
          <div className="flex flex-wrap gap-3">
            <Button variant="primary" disabled={!elegido || busy} onClick={() => setConfirmando(true)}>
              Continuar
            </Button>
            <Button variant="secondary" onClick={cerrar} disabled={busy}>
              Cancelar
            </Button>
          </div>
        </div>
      ) : null}

      {error ? <p role="alert" className="mt-4 font-bold text-red-700">{error}</p> : null}

      {confirmando ? (
        <ConfirmDialog
          title={`¿Cambiar a ${nombre ?? 'esta nutricionista'}?`}
          text="Tu nutricionista actual dejará de acompañarte y el cambio es inmediato."
          confirmLabel="Sí, cambiar"
          busy={busy}
          onConfirm={cambiar}
          onCancel={() => setConfirmando(false)}
        />
      ) : null}
    </section>
  );
}
