import PageHeader from '../components/ui/PageHeader';
import AprobacionAutomatica from '../components/citas/AprobacionAutomatica';

/** /configuracion: ajustes del profesional (psicólogo, nutricionista y administración). Se abre desde el menú de la cuenta. */
export default function ConfiguracionPage() {
  return (
    <>
      <PageHeader title="Configuración" compacto />
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 md:py-8">
        <section aria-labelledby="configuracion-citas" className="space-y-4">
          <h2 id="configuracion-citas" className="display text-2xl text-navy-900">Citas</h2>
          <AprobacionAutomatica />
        </section>
      </div>
    </>
  );
}
