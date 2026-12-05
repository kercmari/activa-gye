import PhaseGate from '../../components/PhaseGate';
import NutriShell from '../../components/nutri/NutriShell';
import { CitasPanel } from '../../components/citas/ListasCitas';

/** /nutri/citas: citas del nutricionista (fase 2). Solo llega aquí el nutricionista o la admin. */
export default function CitasPage() {
  return (
    <PhaseGate phase={2} title="Panel del nutricionista" back={{ to: '/', label: 'Ir al inicio' }}>
      <NutriShell title="Citas">
        <CitasPanel />
      </NutriShell>
    </PhaseGate>
  );
}
