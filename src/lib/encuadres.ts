/**
 * Punto de interés de cada foto (CSS object-position, «x y»). Con `object-cover` centrado se cortaban
 * cabezas y cuerpos (revisión UX 2026-12-07, H5): cada foto dice dónde está lo que debe quedar a la vista.
 * Clave = nombre del archivo; vale para cualquier carpeta (`/img/hero.jpg`, `/img/sports/yoga.jpg`).
 */
export const ENCUADRES: Record<string, string> = {
  // Portada de Deportes (foto de ciclistas en el Cotopaxi): el grupo está a la derecha.
  'hero.jpg': '90% 50%',
  // Tarjetas y portada de cada deporte.
  'baile.jpg': '50% 40%',
  'boxeo.jpg': '65% 45%',
  'colectivos.jpg': '50% 40%',
  'funcional.jpg': '10% 50%',
  'gimnasios.jpg': '40% 50%',
  'natacion.jpg': '52% 75%',
  'otras.jpg': '40% 50%',
  'yoga.jpg': '58% 45%',
};

/** object-position de una foto según su ruta o nombre; `undefined` si no tiene encuadre (queda centrada). */
export function encuadre(src: string): string | undefined {
  const nombre = src.split('?')[0].split('/').pop() ?? '';
  return ENCUADRES[nombre];
}
