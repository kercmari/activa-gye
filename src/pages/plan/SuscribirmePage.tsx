import { useState } from 'react';
import { repo, type ConsultBalance, type PatientSubscription, type SubscriptionPlan } from '../../data';
import { useAuth } from '../../auth/AuthContext';
import { useSettings, usePhase } from '../../auth/SettingsContext';
import PhaseGate from '../../components/PhaseGate';
import { formatDateTimeLong } from '../../components/profile/labels';
import { useAsync } from '../../components/profile/useAsync';
import PageHeader from '../../components/ui/PageHeader';
import { LinkButton } from '../../components/ui/Button';
import { ErrorState, Loading } from '../../components/ui/States';
import DatosTransferencia from '../../components/plan/DatosTransferencia';
import PlanesYPago from '../../components/pagos/PlanesYPago';
import { BeneficiosPlan, SaldoConsultas } from '../../components/pagos/planActivo';

/** Suscripción del paciente: estado del plan, flujo de planes y pago (mismo componente que Mi panel → Pagos). */
export default function SuscribirmePage() {
  const fase2 = usePhase(2);
  // Fase 2 apagada: ni cabecera ni enlaces de la suscripción; solo el candado con salida a «Mi plan».
  if (!fase2) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <PhaseGate phase={2} title="Suscripción" back={{ to: '/mi-plan', label: 'Volver a mi plan' }}>
          {null}
        </PhaseGate>
      </section>
    );
  }
  return (
    <>
      <PageHeader eyebrow="Mi plan" title="Suscripción" subtitle="Tu plan te da consultas con tu nutricionista o psicólogo." back={false} />
      <section className="mx-auto max-w-6xl space-y-6 px-4 py-10">
        <SuscripcionData />
        <div>
          <LinkButton to="/mi-plan/agenda" variant="secondary">Volver a la agenda</LinkButton>
        </div>
      </section>
    </>
  );
}

interface Datos {
  sub: PatientSubscription | null;
  saldo: ConsultBalance | null;
  planes: SubscriptionPlan[];
}

function SuscripcionData() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const state = useAsync<Datos>(async () => {
    const sub = await repo.getMyPatientSubscription();
    if (sub?.status !== 'activa') return { sub, saldo: null, planes: [] };
    const [saldo, planes] = await Promise.all([repo.getMyConsultBalance(), repo.listPatientPlans()]);
    return { sub, saldo, planes };
  }, [userId]);

  if (state.status === 'loading') return <Loading text="Cargando tu suscripción…" />;
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={state.reload} />;
  return <Suscripcion datos={state.data} onRetry={state.reload} />;
}

function Suscripcion({ datos, onRetry }: { datos: Datos; onRetry: () => void }) {
  const { sub, saldo, planes } = datos;
  const { settings } = useSettings();
  // Momento de la carga: fija la comparación de vigencia sin llamar a Date.now() en cada render.
  const [ahora] = useState(() => Date.now());
  const finMs = sub?.current_period_end ? Date.parse(sub.current_period_end) : Number.NaN;
  const activa = sub?.status === 'activa' && Number.isFinite(finMs) && finMs > ahora;

  if (activa && sub) {
    return (
      <div className="space-y-6">
        <div className="rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
          <p className="eyebrow text-brand-orange">Suscripción activa</p>
          <h2 className="display mt-2 text-2xl text-navy-900">{sub.plan_name}</h2>
          {saldo ? (
            <div className="mt-3">
              <SaldoConsultas saldo={saldo} />
            </div>
          ) : (
            <p className="mt-3 text-slate-600">{`Tu suscripción está activa hasta el ${formatDateTimeLong(sub.current_period_end ?? '')}.`}</p>
          )}
          <div className="mt-4">
            <BeneficiosPlan features={planes.find((p) => p.id === sub.plan_id)?.features ?? []} />
          </div>
          <div className="mt-6">
            <LinkButton to="/mi-plan/agenda" variant="secondary">Ver mi agenda y mis recetas</LinkButton>
          </div>
        </div>
        <p className="text-sm text-slate-600">Para renovar o cambiar de plan, elige aquí abajo.</p>
        <PlanesYPago onDone={onRetry} />
        <SoporteCorreo adminEmail={settings.admin_email} />
      </div>
    );
  }

  if (sub?.status === 'pendiente') {
    return (
      <div className="space-y-6">
        <div role="status" className="rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
          <p className="eyebrow text-brand-orange">Solicitud pendiente</p>
          <p className="mt-2 font-extrabold text-navy-900">Tu solicitud de suscripción está registrada.</p>
          <p className="mt-2 text-sm text-slate-600">Transfiere el valor de tu plan e informa el comprobante. La administradora la aprobará al confirmar tu pago.</p>
          <div className="mt-4">
            <LinkButton to="/mi-panel?tab=pagos" variant="blue">Ya transferí: informar comprobante</LinkButton>
          </div>
        </div>
        <DatosTransferencia />
        <SoporteCorreo adminEmail={settings.admin_email} />
      </div>
    );
  }

  if (sub?.status === 'vencida' || (sub?.status === 'activa' && !activa)) {
    return (
      <div className="space-y-6">
        <div role="status" className="rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
          <p className="eyebrow text-brand-orange">Suscripción vencida</p>
          <p className="mt-2 font-extrabold text-navy-900">
            {sub.current_period_end
              ? `Tu suscripción venció el ${formatDateTimeLong(sub.current_period_end)}.`
              : 'Tu suscripción ya no está vigente.'}
          </p>
          <p className="mt-2 text-sm text-slate-600">Elige un plan para volver a tener consultas con tu nutricionista o psicólogo.</p>
        </div>
        <PlanesYPago onDone={onRetry} />
        <SoporteCorreo adminEmail={settings.admin_email} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PlanesYPago onDone={onRetry} />
      <SoporteCorreo adminEmail={settings.admin_email} />
    </div>
  );
}

/** Enlace de correo a la administración para dudas (no es un pedido de suscripción). */
function SoporteCorreo({ adminEmail }: { adminEmail: string }) {
  return (
    <a href={`mailto:${adminEmail}`} className="text-sm font-bold text-brand-blue underline">¿Dudas? Escríbenos por correo</a>
  );
}
