import { Outlet, useLocation } from 'react-router';
import { BottomNav, type PlanTab } from './BottomNav';

/** Qué pestaña queda marcada según la ruta. */
function tabFromPath(pathname: string): PlanTab | null {
  if (pathname.startsWith('/mi-plan/hoy')) return 'hoy';
  if (pathname.startsWith('/mi-plan/progreso')) return 'progreso';
  if (pathname.startsWith('/mi-plan/agenda')) return 'agenda';
  if (pathname.startsWith('/mi-plan/ficha')) return 'ficha';
  if (pathname.startsWith('/mi-plan/suscripcion')) return 'pagos';
  return null;
}

/** Título de la cabecera según la pestaña (un solo encabezado por pantalla). */
function tituloDe(pathname: string): string {
  if (pathname.startsWith('/mi-plan/agenda')) return 'Agenda';
  if (pathname.startsWith('/mi-plan/progreso')) return 'Progreso';
  if (pathname.startsWith('/mi-plan/ficha')) return 'Mi ficha';
  if (pathname.startsWith('/mi-plan/suscripcion')) return 'Plan y pagos';
  return 'Hoy';
}

/** Marco de «Mi plan» (Hoy · Progreso · Agenda), con la barra inferior estilo Base Vital. */
export default function PlanShell() {
  const { pathname } = useLocation();
  const active = tabFromPath(pathname);

  return (
    <div className="min-h-screen bg-surface">
      <header className="bg-navy-900 text-white">
        <div className="mx-auto max-w-6xl px-4 pb-4 pt-4 md:pb-6 md:pt-6">
          <p className="eyebrow !text-brand-blue">Mi plan</p>
          <h1 className="display mt-1 text-2xl text-white md:text-4xl">{tituloDe(pathname)}</h1>
        </div>
      </header>
      <BottomNav active={active} />
      <main className="mx-auto max-w-6xl px-4 pb-32 pt-4 md:pb-12 md:pt-6">
        <Outlet />
      </main>
    </div>
  );
}
