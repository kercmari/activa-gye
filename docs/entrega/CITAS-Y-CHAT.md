# Citas y chat por cita

Guía de cómo funcionan las citas con el psicólogo (fase 3) y con el nutricionista asignado (fase 2), el chat de cada cita y la aprobación automática. Las fases que lo encienden están en [`FASES.md`](FASES.md).

## Reglas generales

- **Quién pide:** solo el paciente. Pide con un día preferido (desde mañana hasta 60 días, hora de Guayaquil), una franja («Mañana (8:00–12:00)» o «Tarde (14:00–18:00)»), una modalidad («En línea» o «Presencial») y un mensaje obligatorio de 3 a 1000 caracteres, por ejemplo «Cuéntale brevemente el motivo».
- **Quién responde:** el profesional de la cita. Aprueba con fecha y hora, con un mensaje obligatorio (por ejemplo, el enlace o la dirección), o rechaza con un mensaje obligatorio. **Siempre hay una respuesta.**
- **Límite:** como máximo 2 citas pendientes entre el mismo paciente y el mismo profesional.
- **Suscripción:** pedir cita requiere una suscripción vigente (cualquier plan pagado). Sin ella, el botón es «Suscribirme» y la base también rechaza la solicitud.
- **Consultas:** cada cita es una **consulta** del plan. Se descuenta **al pedirla**, y si la cita se **rechaza** o se **cancela**, la consulta vuelve. Sin consultas disponibles, la base rechaza la solicitud (`SIN_CONSULTAS`) aunque se llame directo, y la pantalla muestra «Ya usaste las consultas de tu plan este mes.» con el enlace «Ver planes». Las cantidades (2 en el básico, 4 en el avanzado) las cambia la administración en Admin → Planes.
- **Con el nutricionista:** solo el nutricionista asignado (solicitud aceptada) puede recibir la cita. El botón «Agendar cita con tu nutricionista» aparece en Mi panel → Profesionales, con la fase 2 encendida.

## Estados de una cita

| Estado | Qué significa | Se puede escribir en el chat |
|---|---|---|
| Pendiente | Esperando respuesta del profesional | Sí |
| Aprobada | Tiene fecha y hora (`Aprobada · <día y hora>`) | Sí |
| Rechazada | El profesional no la aceptó | No («Esta conversación está cerrada») |
| Cancelada | La canceló el paciente o el profesional | No («Esta conversación está cerrada») |

El paciente o el profesional pueden cancelar una cita pendiente, o una aprobada que todavía no pasó. Pide un mensaje obligatorio, que queda en el chat.

## Dónde se ve

- **Paciente:** Mi panel → Profesionales → **«Mis citas»**. Cada fila muestra el profesional, el tipo, la fecha, el estado y el enlace **«Abrir chat»**. Sin citas: «Aún no tienes citas.»
- **Psicólogo:** `/psico`, con «Solicitudes» (pendientes), «Próximas citas» (aprobadas que no pasaron) e «Historial» (el resto).
- **Nutricionista:** `/nutri/citas`, con las mismas tres listas. Hay un enlace en su menú y en su Tablero («Citas»).
- **Contador:** las solicitudes pendientes se ven como número en el enlace «Citas» o «Mis citas».

## El chat de cada cita (`/citas/:id`)

- Lo ven **solo el paciente y el profesional de esa cita**. Otra persona ve «No tienes acceso» con un enlace de salida.
- La solicitud es el primer mensaje. La respuesta del profesional (aprobar, rechazar o cancelar) aparece como mensaje con una etiqueta de evento, por ejemplo «Cita aprobada para el …», «Cita rechazada» o «Cita cancelada».
- Después, los dos pueden seguir escribiendo (de 1 a 1000 caracteres) mientras la cita esté pendiente o aprobada.
- **No es tiempo real.** El hilo se actualiza al abrir la página, al volver a la pestaña del navegador y con el botón **«Actualizar»**. Para ver un mensaje nuevo, hay que volver a abrir la cita o pulsar «Actualizar».
- **Avisos:** cada mensaje nuevo, cada respuesta y cada cancelación llegan como aviso a la campanita, con un enlace al chat. Si ya hay un aviso sin leer de la misma cita, no se crea otro: se actualiza el que hay.
- **Privacidad:** la administración **no lee los chats**, porque es atención de salud. Nadie fuera de la cita los ve, y la base de datos lo hace cumplir.

## Aprobación automática

**Qué hace:** cada solicitud **nueva** de un paciente queda **aprobada al instante**, sin que el profesional tenga que responder.

**Dónde se activa:** en el panel del profesional, en la sección **«Aprobación automática»** (`/psico` o `/nutri/citas`). Ahí están:

- el interruptor «Aprobar automáticamente las solicitudes nuevas»;
- el campo **«Respuesta automática»** (de 3 a 500 caracteres). Por defecto dice: «¡Hola! Tu cita quedó confirmada para el día que elegiste. Si necesitas cambiarla, escríbeme por aquí.»;
- el botón «Guardar».

Se puede desactivar en cualquier momento.

**Qué pasa con una solicitud automática:**

- la cita queda **Aprobada** con la hora fija: el día preferido a las **9:00** si la franja es mañana, o a las **15:00** si es tarde, en hora de Guayaquil;
- el chat recibe la respuesta del profesional con la etiqueta **«Respuesta automática»**;
- el paciente recibe el aviso «Tu cita fue aprobada», y el profesional recibe «Cita aprobada automáticamente».

**Qué no hace:**

- No afecta a las solicitudes pendientes. Esas se responden a mano.
- No es inteligencia artificial, ni un bot, ni una respuesta en tiempo real. Es una **regla fija en la base de datos**: si el interruptor está encendido, aprueba con la hora y el mensaje guardados, y nada más.
