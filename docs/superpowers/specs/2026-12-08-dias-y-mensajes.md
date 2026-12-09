# Brief: todo por día y Mensajes tipo Messenger (2026-12-08)

Pedido de la dueña: «el profesional da una receta o un seguimiento por día: deben estar dentro del día, se despliega y se ve el detalle» y «Mensajes es un sancocho: dividir; si es mensajería, formato Facebook».

## A. Todo dentro del día (paciente)
- Datos: `plan_days` (un día = `day`, `title`, `meals`, `exercise`, `notes`, de una receta) y `followups` (`followup_date`, peso, cintura, observaciones, recomendaciones). `repo.listPlanDays(uid, desde, hasta)`, `repo.listFollowups(uid)`.
- Hoy: se quitan los bloques sueltos «Mis recetas» y «Receta de hoy» de arriba. Dentro de la tarjeta del día («Tu lista de hoy»), debajo de la lista: «De tu nutricionista» desplegable (cerrado) con el día de la receta (`PlanDayCard`) y, si hay seguimiento con fecha de hoy, «Seguimiento» con sus datos. Sin datos de ese día, no se muestra nada.
- Agenda: al abrir un día se ve su receta (ya existe) y también su seguimiento de esa fecha. La lista completa de recetas pasa al final de Agenda, cerrada («Todas mis recetas»).

## B. Mensajes = solo conversaciones
- `/solicitudes` muestra solo la lista de conversaciones con estilo Messenger: avatar con iniciales, nombre, rol (Nutricionista / Psicólogo), vista previa del último mensaje en una línea, hora relativa a la derecha; toda la fila abre el chat (`hilo.link`). Vacío: «Aún no tienes conversaciones.»
- Todo lo demás (atención activa, cancelar, calificar, agendar cita, elegir psicólogo, mis citas) se va a una página nueva `/profesionales` «Mis profesionales» (solo paciente; profesionales a su panel como `/mi-plan`), con enlace desde la cabecera de Mensajes y desde el menú de la cuenta del paciente. Los seguimientos salen de ahí (ya están en cada día).
- Sin plan: la tarjeta «Ver planes» actual se mantiene.

## Fuera
- Vista de dos paneles en escritorio (lista + chat a la vez): no, por costo; el chat abre en su página.
- Sin cambios de base de datos.
