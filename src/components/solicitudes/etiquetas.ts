import type { CareMessage, CareThread, MyThread } from '../../data';
import type { BadgeTone } from '../ui/Badge';

/** Tipo de hilo en la bandeja. */
export function tipoHilo(hilo: MyThread): string {
  if (hilo.type === 'solicitud') return 'Nutricionista';
  return hilo.professional_role === 'psicologo' ? 'Cita con psicólogo' : 'Cita con nutricionista';
}

/** Estado de una solicitud de nutricionista, con su color. */
export function estadoSolicitud(estado: CareThread['status'] | string): { label: string; tone: BadgeTone } {
  switch (estado) {
    case 'abierta': return { label: 'Esperando respuesta', tone: 'orange' };
    case 'aceptada': return { label: 'Aceptada', tone: 'green' };
    case 'finalizada': return { label: 'Finalizada', tone: 'slate' };
    case 'cancelada': return { label: 'Cerrada', tone: 'slate' };
    default: return { label: estado, tone: 'slate' };
  }
}

/** Estado de un hilo en la bandeja (solicitud o cita), con su color. */
export function estadoHilo(hilo: MyThread): { label: string; tone: BadgeTone } {
  if (hilo.type === 'solicitud') return estadoSolicitud(hilo.status);
  switch (hilo.status) {
    case 'pendiente': return { label: 'Pendiente', tone: 'orange' };
    case 'aprobada': return { label: 'Aprobada', tone: 'green' };
    case 'rechazada': return { label: 'Rechazada', tone: 'slate' };
    case 'cancelada': return { label: 'Cancelada', tone: 'slate' };
    default: return { label: hilo.status, tone: 'slate' };
  }
}

/** Etiqueta del evento que aparece en el chat. */
export function etiquetaEvento(evento: CareMessage['event']): string | null {
  switch (evento) {
    case 'solicitud': return 'Solicitud enviada';
    case 'aceptada': return 'Solicitud aceptada';
    case 'rechazada': return 'Solicitud rechazada';
    case 'cancelada': return 'Solicitud cerrada';
    default: return null;
  }
}

/** Nombre y rol de quien escribe, como sale en el chat. El admin sale como «Administración VITGO». */
export function quienEscribe(msg: CareMessage): string {
  if (msg.sender_role === 'admin') return 'Administración VITGO';
  if (msg.sender_role === 'nutricionista') return `${msg.sender_name} · Nutricionista`;
  return `${msg.sender_name} · Paciente`;
}

/** Hora corta en español de Ecuador. */
export function hora(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' });
}

/** Fecha y hora corta para la bandeja. */
export function fechaCorta(iso: string): string {
  return new Date(iso).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}
