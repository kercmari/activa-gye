/** Traduce errores de Supabase (Postgres, Auth y red) a AppError con mensaje en español (dueño: D1). */
import { AppError } from '../types';

export const MENSAJES: Record<string, string> = {
  SIN_SESION: 'Inicia sesión para continuar.',
  CREDENCIALES: 'Correo o contraseña incorrectos.',
  CORREO_EN_USO: 'Ya existe una cuenta con este correo. Por favor ingresa con tus credenciales.',
  CORREO_SIN_CONFIRMAR: 'Revisa tu correo para confirmar la cuenta y luego inicia sesión.',
  MENOR_DE_16: 'Debes tener al menos 16 años para registrarte.',
  SOLO_ADMIN: 'Solo el administrador puede hacer esto.',
  SOLO_NUTRICIONISTA: 'Solo los nutricionistas pueden hacer esto.',
  NO_EXISTE: 'No encontramos eso. Puede que ya no exista.',
  YA_TOMADA: 'Otro nutricionista ya aceptó esta solicitud.',
  YA_TOMADA_O_NO_EXISTE: 'Otro nutricionista ya aceptó esta solicitud.',
  FOTO_SIN_CONSENTIMIENTO: 'Necesitamos tu permiso para guardar la foto.',
  FOTO_MENOR_18: 'Las fotos de cuerpo solo se guardan para mayores de 18 años.',
  FOTO_INVALIDA: 'La foto debe ser jpg, png o webp de hasta 5 MB.',
  DEMASIADOS_MENSAJES: 'Enviaste muchos mensajes. Intenta en una hora.',
  DATOS_INVALIDOS: 'Revisa los datos e inténtalo de nuevo.',
  NO_PUEDES_CAMBIAR_TU_ROL: 'No puedes cambiar tu propio rol.',
  CUENTA_NO_EXISTE: 'No encontramos esa cuenta.',
  ESPERA_CORREO: 'Ya enviamos un correo hace poco. Espera un minuto antes de pedir otro.',
  ADMIN_NO_PERMITIDO: 'Ese correo no está en la lista de administradores permitidos.',
  ROL_PROTEGIDO: 'No puedes cambiar tu rol desde aquí.',
  CUPO_LLENO: 'Por ahora no hay cupos para nuevos pacientes. Inténtalo más adelante.',
  FASE_NO_ACTIVA: 'Esta función aún no está habilitada.',
  REQUIERE_NUTRICIONISTA: 'Por tus condiciones de salud, una nutricionista debe revisar tu caso. Pide atención directa desde «Nutricionista».',
  SIN_PLANTILLA: 'Todavía no hay un plan disponible para tu perfil. Pide atención a una nutricionista.',
  FALTA_FICHA: 'Primero completa tu ficha para pedir un nutricionista.',
  YA_TIENES_SOLICITUD: 'Ya tienes una solicitud en curso.',
  SIN_SUSCRIPCION: 'Necesitas una suscripción activa.',
  SOLO_DUENA: 'Solo la dueña puede cambiar las fases.',
  YA_ES_TU_NUTRI: 'Ya es tu nutricionista.',
  CUPO_PLAN_LLENO: 'Llegaste al cupo de pacientes de tu plan.',
  YA_TIENES_SUSCRIPCION: 'Ya tienes una suscripción activa.',
  NO_ES_TU_PACIENTE: 'Esa persona no es tu paciente.',
  NO_PERMITIDO: 'No tienes permiso para hacer esto.',
  NO_ASIGNADA_A_TI: 'Esta solicitud no está asignada a ti.',
  PLAN_MUY_CORTO: 'El plan es muy corto. Escribe más detalle.',
  SIN_RECETAS: 'Este paciente ya usó sus recetas de este período. Podrá recibir más cuando renueve su suscripción.',
  SIN_SUSCRIPCION_PACIENTE: 'Este paciente no tiene una suscripción activa.',
  LIMITE_DIARIO: 'Llegaste a tu límite de registros de hoy. Mejora tu plan para registrar más.',
  PACIENTE_NO_REGISTRADO: 'No hay una cuenta con ese correo. Pídele que se registre y vuelve a agregarlo.',
  PACIENTE_OCUPADO: 'Ese paciente ya está con una nutricionista.',
  RECETA_REQUERIDA: 'Cada día del calendario debe pertenecer a una receta. Crea una receta primero.',
  RECETA_CERRADA: 'Esta receta ya fue entregada y no se puede cambiar.',
  DIA_OCUPADO: 'Ese día ya tiene una receta. Elige un día libre.',
  SIN_BASE: 'Esta función necesita la base de datos. Inténtalo más tarde.',
  NUTRI_NO_DISPONIBLE: 'Esa nutricionista ya no tiene cupo. Elige otra o deja que VITGO te asigne una.',
  COMPROBANTE_TIPO: 'El comprobante debe ser una foto JPG, PNG o WEBP, o un PDF.',
  COMPROBANTE_GRANDE: 'El comprobante no puede pesar más de 5 MB.',
  COMPROBANTE_RUTA: 'El archivo del comprobante no corresponde a tu cuenta. Vuelve a subirlo.',
  COMPROBANTE_NUMERO: 'El número de comprobante debe tener entre 4 y 100 caracteres.',
  PROFESIONAL_NO_VALIDO: 'Ese profesional no puede atender esta cita. Elige otro.',
  CITA_FECHA: 'Elige un día desde mañana y hasta dentro de 60 días.',
  CITA_LIMITE: 'Ya tienes 2 solicitudes pendientes con este profesional. Espera su respuesta antes de pedir otra.',
  CITA_MENSAJE: 'El mensaje debe tener entre 3 y 1000 caracteres.',
  CHAT_CERRADO: 'Esta cita ya no admite mensajes porque fue rechazada o cancelada.',
  ESTADO_INVALIDO: 'Esta cita ya no se puede cambiar.',
  SIN_CONSULTAS: 'Ya usaste las consultas de tu plan este mes.',
  SOLICITUD_MENSAJE: 'El mensaje no tiene un largo válido: de 3 a 1000 caracteres (al pedir nutricionista, de 10 a 1000).',
  NUTRI_YA_ASIGNADO: 'Ya tienes una nutricionista asignada.',
  NUTRI_SIN_CUPO: 'Esa nutricionista ya no tiene cupo. Elige otra o deja que VITGO te asigne una.',
  RED: 'No pudimos conectarnos. Revisa tu internet.',
};

const RED_PATRON = /failed to fetch|networkerror|network request failed|load failed|fetch failed/i;

function mensajeDe(e: unknown): string {
  if (typeof e === 'string') return e;
  if (e && typeof e === 'object' && 'message' in e && typeof (e as { message: unknown }).message === 'string') {
    return (e as { message: string }).message;
  }
  return '';
}

/** Convierte cualquier error (Postgres, Auth, red, AppError) en AppError con código y mensaje en español. */
export function toAppError(e: unknown): AppError {
  if (e instanceof AppError) return e;
  const message = mensajeDe(e).trim();

  if (MENSAJES[message]) return new AppError(message, MENSAJES[message]);
  if (message === 'Invalid login credentials') return new AppError('CREDENCIALES', MENSAJES.CREDENCIALES);
  if (/rate limit|only request this after|over_email_send_rate_limit/i.test(message)) return new AppError('ESPERA_CORREO', MENSAJES.ESPERA_CORREO);
  if (message === 'User already registered') return new AppError('CORREO_EN_USO', MENSAJES.CORREO_EN_USO);
  if (/jwt|auth session missing|sin sesión/i.test(message)) return new AppError('SIN_SESION', MENSAJES.SIN_SESION);
  if (RED_PATRON.test(message)) return new AppError('RED', MENSAJES.RED);
  return new AppError('DATOS_INVALIDOS', MENSAJES.DATOS_INVALIDOS);
}

/** Devuelve `data` o lanza el error traducido. Úsalo con cada respuesta de Supabase. */
export function unwrap<T>(res: { data: T | null; error: unknown }): T {
  if (res.error) throw toAppError(res.error);
  return res.data as T;
}
