/**
 * true mientras se leen las fases (app_settings). Va en un módulo aparte de SettingsContext para que
 * PhaseGate funcione en las pruebas que simulan SettingsContext: sin proveedor vale false.
 */
import { createContext, useContext } from 'react';

export const CargaFases = createContext(false);

export function useCargandoFases(): boolean {
  return useContext(CargaFases);
}
