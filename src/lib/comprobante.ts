/** Reglas del comprobante de pago (foto o PDF, hasta 5 MB). Lo usan el repo y los formularios. */

export const COMPROBANTE_TIPOS = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
export const COMPROBANTE_MAX = 5 * 1024 * 1024;

/** Extensión de archivo según el tipo MIME del comprobante. */
export const EXTENSION_COMPROBANTE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

/** Código de error si el archivo no sirve; null si está bien. */
export function validarComprobante(file: File): 'COMPROBANTE_TIPO' | 'COMPROBANTE_GRANDE' | null {
  if (!COMPROBANTE_TIPOS.includes(file.type)) return 'COMPROBANTE_TIPO';
  if (file.size > COMPROBANTE_MAX) return 'COMPROBANTE_GRANDE';
  return null;
}
