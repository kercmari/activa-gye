import PhaseGate from '../../components/PhaseGate';
import AdminShell from '../../components/admin/AdminShell';
import { CitasAdministracion } from '../../components/panel/ProfesionalesTab';

/** Admin → Citas: pedir citas a cualquier profesional sin plan (antes Mi panel → Profesionales de la administración). */
export default function AdminCitasPage() {
  return (
    <PhaseGate phase={2} title="Citas" back={{ to: '/admin', label: 'Volver al resumen' }}>
      <AdminShell title="Citas">
        <CitasAdministracion />
      </AdminShell>
    </PhaseGate>
  );
}
