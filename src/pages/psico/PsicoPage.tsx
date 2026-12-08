import PhaseGate from '../../components/PhaseGate';
import { CitasPanel } from '../../components/citas/ListasCitas';

/** /psico: panel del psicólogo (fase 3). Una sola navegación (la de la cabecera) y cabecera baja. La guarda de rol está en App.tsx. */
export default function PsicoPage() {
  return (
    <PhaseGate phase={3} title="Panel del psicólogo" back={{ to: '/', label: 'Ir al inicio' }}>
      <section className="bg-surface">
        <header className="bg-navy-900 text-white">
          <div className="mx-auto max-w-6xl px-4 py-5 md:py-8">
            <h1 className="display text-3xl text-white md:text-4xl">Mis citas</h1>
          </div>
        </header>
        <div className="mx-auto max-w-6xl px-4 py-6 md:py-8">
          <CitasPanel />
        </div>
      </section>
    </PhaseGate>
  );
}
