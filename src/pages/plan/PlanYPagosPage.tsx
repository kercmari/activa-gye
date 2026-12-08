/** Mi plan → «Plan y pagos»: estado del plan, elegir o renovar plan, comprobantes y cobros (antes Mi panel → Pagos y Mi plan → Suscripción). */
import { useSettings } from '../../auth/SettingsContext';
import PagosTab from '../../components/panel/PagosTab';

export default function PlanYPagosPage() {
  const { settings } = useSettings();
  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <p className="text-slate-600">Tu plan te da consultas con tu nutricionista o psicólogo. Aquí también ves tus cobros y comprobantes.</p>
      <PagosTab />
      <a href={`mailto:${settings.admin_email}`} className="inline-block text-sm font-bold text-brand-blue underline">¿Dudas? Escríbenos por correo</a>
    </section>
  );
}
