import { useEffect, useState } from 'react';
import type { MyThread } from '../../data';

const CONSULTA_ESCRITORIO = '(min-width: 768px)';

/** Escritorio (md y más). Sin `matchMedia` (pruebas) cuenta como celular. */
export function esEscritorio(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(CONSULTA_ESCRITORIO).matches;
}

/** Vale `true` en escritorio y se actualiza si la ventana cambia de ancho. */
export function useEsEscritorio(): boolean {
  const [escritorio, setEscritorio] = useState(esEscritorio);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const consulta = window.matchMedia(CONSULTA_ESCRITORIO);
    const alCambiar = () => setEscritorio(consulta.matches);
    consulta.addEventListener('change', alCambiar);
    return () => consulta.removeEventListener('change', alCambiar);
  }, []);
  return escritorio;
}

/** Clave de un hilo en la URL: `solicitud:<id>` o `cita:<id>`. */
export function claveHilo(hilo: MyThread): string {
  return `${hilo.type}:${hilo.id}`;
}
