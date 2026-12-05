import PhaseGate from '../../components/PhaseGate';
import PageHeader from '../../components/ui/PageHeader';
import { CitasPanel } from '../../components/citas/ListasCitas';

/** /psico: panel del psicólogo (fase 3). La guarda de rol está en App.tsx. */
export default function PsicoPage() {
  return (
    <PhaseGate phase={3} title="Panel del psicólogo" back={{ to: '/', label: 'Ir al inicio' }}>
      <section className="bg-surface">
        <PageHeader eyebrow="PANEL DEL PSICÓLOGO" title="Mis citas" back="/" />
        <div className="mx-auto max-w-6xl px-4 py-8 md:py-12">
          <CitasPanel />
        </div>
      </section>
    </PhaseGate>
  );
}
