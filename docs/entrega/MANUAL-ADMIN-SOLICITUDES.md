# Manual corto para la administración: solicitudes de nutricionista

Para ver y responder las solicitudes de nutricionista que hacen los pacientes. Lo puede hacer cualquier cuenta de administración. Las fases que lo encienden están en [`FASES.md`](FASES.md) (es la fase 2).

## Qué es una solicitud

Cuando un paciente con plan activo pide un nutricionista, elige a uno y le escribe un mensaje con lo que quiere lograr o el detalle de su problema. Esa solicitud es un **hilo** de mensajes entre el paciente, el nutricionista elegido y la administración.

- **Solo son solicitudes de nutricionista.** Las **citas no aparecen aquí**: los chats de las citas son privados y la administración no los lee (ver [`CITAS-Y-CHAT.md`](CITAS-Y-CHAT.md)).
- Las solicitudes que se ven aquí son las **abiertas** (esperando al nutricionista) y las **aceptadas** (el nutricionista ya la atiende).

## Pasos

1. Entra con tu cuenta de administración.
2. Abre **«Solicitudes de nutricionista»** (`/admin/solicitudes`) desde el menú de administración o desde el inicio de administración. El número indica cuántas solicitudes siguen abiertas.
3. Cada fila muestra:
   - el nombre del paciente;
   - el nombre del nutricionista;
   - el último mensaje;
   - la fecha del último mensaje.
4. Pulsa **«Abrir chat»**. Se abre `/solicitudes/<id>`, con el mensaje del paciente y los demás mensajes en orden.
5. Escribe tu respuesta (de 1 a 1000 caracteres) y envíala. El paciente y el nutricionista reciben un aviso.

## Qué puedes y qué no puedes hacer

- **Sí** puedes leer y responder el hilo de una solicitud de nutricionista.
- **No** aceptes ni rechaces en nombre del nutricionista. Solo el nutricionista elegido puede aceptar o rechazar la solicitud. Tu papel es responder dudas y orientar al paciente.
- **No** veas ni busques chats de citas. La base de datos no lo permite.
- **No** compartas el contenido de los mensajes fuera de la atención del paciente.

## Cómo sabe el paciente lo que respondiste

El hilo se actualiza cuando el paciente abre su chat, vuelve a la pestaña o pulsa **«Actualizar»**. **No es tiempo real**: si el paciente no ha abierto la página, no verá tu respuesta hasta que la revise. Puedes avisarle por el canal que uses.

## Si algo sale mal

- Si la lista da error, pulsa **Reintentar** o vuelve a cargar la página.
- Si una solicitud aparece como «No tienes acceso», la cuenta que la abre no es participante del hilo. Vuelve a «Solicitudes de nutricionista» y ábrela desde ahí.
- Si el enlace no aparece en el menú, revisa que la **fase 2** esté encendida en Admin → Fases.
