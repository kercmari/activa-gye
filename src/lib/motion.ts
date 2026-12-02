/**
 * Base común de animaciones (ronda 19). Toda animación con GSAP importa desde aquí, no desde 'gsap' suelto,
 * para que los plugins queden registrados una sola vez y todas usen las mismas curvas y duraciones.
 * Reglas: solo transform/opacity; con REDUCED todo queda en su estado final (usar gsap.matchMedia()).
 */
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

/** Entradas y hover con transform. */
export const EASE_ENTER = 'cubic-bezier(0.22, 1, 0.36, 1)';
/** Deslizar en pantalla (pestañas, paneles). */
export const EASE_MOVE = 'cubic-bezier(0.25, 1, 0.5, 1)';
/** Curvas GSAP equivalentes. */
export const GSAP_EASE_ENTER = 'expo.out';
export const GSAP_EASE_MOVE = 'power3.out';

/** Duraciones en segundos (GSAP). press: botón; ui: cambios de interfaz; hero: portada completa (máximo). */
export const DUR = { press: 0.12, ui: 0.24, hero: 1.0 } as const;

/** Media query de reducir movimiento. */
export const REDUCED = '(prefers-reduced-motion: reduce)';
/** Media query con movimiento permitido (para gsap.matchMedia().add). */
export const MOTION_OK = '(prefers-reduced-motion: no-preference)';

/** true si la persona pidió reducir movimiento (o no hay matchMedia, p. ej. en pruebas). */
export function prefiereMenosMovimiento(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia(REDUCED).matches;
}

export { gsap, useGSAP, ScrollTrigger, SplitText };
