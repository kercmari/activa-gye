import { Outlet } from 'react-router';
import Header from './Header';
import Footer from './Footer';
import { useDestinos } from './useDestinos';

/** Marco de todas las páginas: encabezado, contenido y pie. */
export default function Layout() {
  // Con la barra inferior de la cuenta (celular), el pie deja espacio para que no la tape.
  const { barra } = useDestinos();
  return (
    <div className={`flex min-h-screen flex-col bg-surface ${barra ? 'pb-20 lg:pb-0' : ''}`}>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 focus:font-bold focus:text-navy-900 focus:shadow-lg"
      >
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
