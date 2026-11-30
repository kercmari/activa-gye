/**
 * Enlace de WhatsApp (wa.me) con un mensaje prellenado. No lleva número: la persona
 * elige con quién chatear al abrirlo.
 */
export function whatsappLink(texto: string): string {
  return 'https://wa.me/?text=' + encodeURIComponent(texto);
}
