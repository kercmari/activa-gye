import { usePhase } from '../../auth/SettingsContext';
import { LinkButton } from '../ui/Button';

/** Tarjeta del paciente sin plan activo: «Ver planes». La usan Mensajes y Mis profesionales. */
export default function SinPlanCard() {
  const fase3 = usePhase(3);
  return (
    <section aria-labelledby="sin-plan-titulo" className="mx-auto max-w-xl rounded-[1.75rem] bg-white p-6 text-center shadow-xl shadow-navy-900/5 sm:p-8">
      <h2 id="sin-plan-titulo" className="display text-2xl text-navy-900">Aún no tienes mensajes</h2>
      <p className="mx-auto mt-3 max-w-md text-slate-600">
        {fase3 ? 'Con un plan escribes a tu nutricionista y agendas con un psicólogo.' : 'Con un plan escribes a tu nutricionista.'}
      </p>
      <div className="mt-6 flex justify-center">
        <LinkButton to="/mi-plan/suscripcion" variant="primary">Ver planes</LinkButton>
      </div>
    </section>
  );
}
