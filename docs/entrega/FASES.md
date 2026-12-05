# Fases de Activa GYE

Activa GYE se entrega en tres fases. Cada fase se enciende desde la base (tabla `app_settings`, una sola fila) y se cambia desde **Admin → Fases** (casillas y cupo). La base hace cumplir las fases: aunque alguien se salte la pantalla, si una fase está apagada la base rechaza la acción.

## Qué incluye cada fase

| Fase | Qué se entrega | Quién lo usa |
|---|---|---|
| **1. Ingreso y ficha** | Registro e ingreso reales (Supabase). Panel del paciente con su **ficha inicial**: nombre, fecha de nacimiento (muestra la edad), género, peso, estatura y una **foto de cuerpo entero** (estado inicial, con consentimiento). Pestañas «Calendario y progreso» y «Pagos» visibles pero bloqueadas con «Próximamente». **Cupo de pacientes** (límite configurable). Lugares deportivos guardados en la base. | Paciente, admin |
| **2. Nutricionista** | El paciente **solicita nutricionista**; los nutricionistas ven la bolsa de solicitudes y el primero que la **acepta** la atiende (como Uber). Panel del nutricionista: **tablero**, **notificaciones**, **ficha de seguimiento** de cada paciente, **calendario** del plan (el paciente marca cada día como cumplido = su progreso). **Suscripción** del nutricionista a la plataforma y **facturas** del paciente, con **pago manual** por transferencia (el admin o el nutricionista marca «pagada»). **Pagos con planes:** en Mi panel → Pagos (y en la suscripción) el paciente elige **Gratis**, **Plan básico** o **Plan avanzado** en dos pasos («Elige tu plan» y «Paga y envía tu comprobante»); cada plan muestra sus beneficios. Los planes de pago se cuentan en **consultas**: el **Plan básico** incluye **2 consultas al mes** y el **Plan avanzado**, **4**; la administración cambia esas cantidades en Admin → Planes. Las recetas ya no tienen límite. **Pedir nutricionista:** ya con el plan activo, el paciente elige a su nutricionista y le escribe un mensaje (de 10 a 1000 caracteres) con lo que quiere lograr; el nutricionista **acepta o rechaza con mensaje**, y la administración puede leer y responder ese hilo (ver [`MANUAL-ADMIN-SOLICITUDES.md`](MANUAL-ADMIN-SOLICITUDES.md)). Paga por transferencia con los **datos de transferencia de demostración** (banco y cuenta de prueba, marcados «Datos de demostración»; no son datos reales) y **sube la foto o el PDF del comprobante** (hasta 5 MB) con su número. Queda «En revisión». **Solo la administración** activa la suscripción al aprobarla en Admin → Aprobaciones (sección «Suscripciones por aprobar», con «Ver comprobante»); recién entonces se activa su plan con sus consultas y se desbloquean los días 8 en adelante del calendario. Al pagar ya no se elige nutricionista: se pide después, con mensaje. **Citas con el nutricionista asignado:** con suscripción vigente y consultas disponibles, el paciente pide una cita (día, franja, modalidad y mensaje); cada cita descuenta una consulta al pedirla, y si se rechaza o se cancela, la consulta vuelve. El nutricionista la aprueba con hora y mensaje o la rechaza con mensaje, y cada cita tiene su chat (ver [`CITAS-Y-CHAT.md`](CITAS-Y-CHAT.md)). | Paciente, nutricionista, admin |
| **3. Para todos** | **Registro abierto** (sin cupo). **Psicología con cuenta propia:** los psicólogos se registran con «Soy psicólogo», la administración los aprueba en **Admin → Aprobaciones** y entran a su panel `/psico`. La vitrina `/psicologia` está abierta a todos, pero **agendar cita y elegir psicólogo requieren una suscripción vigente** (cualquier plan pagado) y consultas disponibles (cada cita descuenta una consulta). Sin psicólogos aprobados se ven los perfiles de demostración, con el botón «Pronto disponible» y sin posibilidad de agendar (ver [`CITAS-Y-CHAT.md`](CITAS-Y-CHAT.md)). **300 lugares con datos referenciales** (precios, horarios y servicios de referencia, marcados «Dato referencial · confirma con el lugar» hasta que el lugar los verifique). **Completar datos de los lugares** (precios, horarios, servicios) con la pantalla «Datos de lugares» del admin. **Calificaciones y reseñas** (estrellas + comentario) de nutricionistas y lugares. **Reporte de progreso en PDF** (descargable desde el navegador) y **correos** de aviso enviados con **Gmail** (función `enviar-correo`; no usa Brevo). | Todos |

## Mi plan y la guía

**Mi plan** tiene tres pestañas: **Hoy**, **Progreso** y **Agenda**. No hay pestaña Guía. La guía de nutrición vive dentro del **registro diario** de Hoy, en la tarjeta **«Guía de hoy · Día N»**: muestra un consejo del día (que se despliega en Sí / Evita / Pasos) y el enlace **«Ver toda la guía»**, que abre `/guia`. Es contenido general; no reemplaza al nutricionista.

## Planes por consultas y solicitudes (fase 2)

- **Qué es una consulta:** una cita con el psicólogo o con el nutricionista que el paciente elige. Se descuenta **al pedirla**; si la cita se **rechaza** o se **cancela**, la consulta **vuelve** al plan. Aprobar una cita no cambia el saldo.
- **Cuántas:** Plan básico, 2 al mes; Plan avanzado, 4 al mes. Admin → Planes → «Consultas al mes» (de 0 a 60) las cambia. Sin consultas, la cita no se puede pedir y se ve «Ya usaste las consultas de tu plan este mes.».
- **Saldo:** Mi panel → Pagos muestra «Te quedan X de Y consultas · vence el …», con la lista de beneficios del plan debajo.
- **Solicitud de nutricionista:** en Mi panel → Profesionales, con el plan activo, el paciente ve la vitrina «Elige tu nutricionista» (solo los que tienen cupo), elige uno y escribe su mensaje. Con una solicitud abierta, ve «Solicitud enviada a …» y puede cambiar a quién se la envía.
- **Menú «Solicitudes»** (arriba): lleva a `/solicitudes`, la lista de todos los profesionales que el paciente pidió (nutricionistas y citas), con su estado y el último mensaje. Muestra un número si hay avisos sin leer. Cada hilo abre su chat. **No es tiempo real:** se actualiza al abrir, al volver a la pestaña y con «Actualizar».
- **Quién lee el hilo de una solicitud de nutricionista:** el paciente, ese nutricionista y la administración. **Los chats de las citas siguen privados**: la administración no los lee.

## Cómo se activa

1. Entrar como administrador (`admin@activagye.test` en la base local; ver `CUENTAS-DE-PRUEBA.md`).
2. Abrir **Admin → Fases** (solo lo ve la cuenta con permiso de fases; ver «Quién ve Fases»).
3. Marcar o desmarcar **Fase 1**, **Fase 2** o **Fase 3**, o cambiar el **cupo de pacientes** (mientras la fase 3 está apagada).
4. Pulsar **Guardar cambios**. Aparece «Cambios guardados».

Las páginas leen las fases al abrir (`get_public_settings()`). Con una fase apagada, sus vistas **no aparecen** en el menú, ni en los enlaces, ni en las tarjetas. Si alguien abre a mano la dirección de una vista apagada, ve el aviso «Próximamente» con un enlace de salida.

## Quién ve Fases (solo la dueña)

Las fases son una decisión de la dueña. Por eso **Fases** está reservada a una sola cuenta de administración, la que tiene el permiso `manages_phases` en la base.

- En el menú de administración, **Fases** aparece solo para esa cuenta, y en Admin → Resumen su tarjeta tampoco aparece para las demás.
- Otra administradora (por ejemplo `admin2@activagye.test` en la base local) ve y hace todo lo demás: aprobaciones, suscripciones, planes, lugares y usuarios.
- Si una administradora sin el permiso abre `/admin/fases` a mano, ve «No tienes acceso» con un enlace de vuelta a `/admin`.
- La base hace cumplir la regla: si una administradora sin el permiso intenta cambiar las fases o el cupo, aunque llame directo a la base de datos, la base lo rechaza con `SOLO_DUENA`.

**No hay botón para dar este permiso, y la app no puede cambiarlo.** Se da desde la base: es una columna de la tabla de perfiles (`profiles.manages_phases`), y ningún usuario la puede modificar desde la aplicación (un guardia en la base congela la columna para las cuentas comunes). Por eso, al desplegar, la cuenta de la dueña recibe `manages_phases = true` con una consulta hecha a mano, solo para su correo, y el correo no se guarda en el repositorio. Así nadie puede darse el permiso a sí mismo desde la pantalla, y una cuenta no puede escalar sus privilegios.

## Profesionales y Aprobaciones

**Profesionales** (en Mi panel; antes se llamaba «Mi nutricionista», y `?tab=nutricionista` sigue abriendo la misma pestaña). Es de la fase 2.

- **Tu nutricionista:** lo de siempre (solicitar, ver el asignado, seguimientos, reseñas y cancelar). Con una **suscripción activa**, aparece el botón **«Cambiar de nutricionista»** (o **«Elegir mi nutricionista»** si todavía no tiene uno). Abre la lista de nutricionistas con cupo, sin el nutricionista actual. El cambio es inmediato. Si nadie tiene cupo, dice «Por ahora no hay nutricionistas con cupo». Sin suscripción aparece la franja «Suscríbete para elegir tu nutricionista» con el botón **Suscribirme**.
- **Elige tu psicólogo** (solo con la fase 3 encendida): la vitrina de psicólogos aprobados. Con suscripción vigente, el botón **«Agendar cita»** abre la solicitud de cita; sin suscripción, el botón **«Suscribirme»** lleva a Mi panel → Pagos. Si todavía no hay psicólogos aprobados, se muestran los perfiles de demostración con «Pronto disponible», que no se pueden agendar.
- **Mis citas:** debajo de las dos secciones, con las citas del nutricionista y del psicólogo según la fase encendida (ver [`CITAS-Y-CHAT.md`](CITAS-Y-CHAT.md)).
- Con la fase 2 apagada, la pestaña no existe. Con la fase 3 apagada, no hay nada de psicólogos.

**Aprobaciones** (Admin → Aprobaciones, el primer punto del menú después de Resumen; muestra un contador de pendientes). Tiene dos secciones, cada una con su mensaje de «No hay nada por aprobar» cuando está vacía:

- **Suscripciones por aprobar:** las mismas filas que antes estaban en Admin → Suscripciones (plan, monto, nutricionista elegido o «VITGO asigna», número de comprobante, «Ver comprobante», aprobar y anular).
- **Profesionales por aprobar:** las cuentas pendientes de nutricionista y de psicólogo, con nombre, correo, rol pedido («Nutricionista» o «Psicólogo»), especialidad y fecha, y los botones **Aprobar** y **Rechazar**. El manual corto está en [`MANUAL-ADMIN-PSICOLOGOS.md`](MANUAL-ADMIN-PSICOLOGOS.md).

Admin → Resumen tiene una tarjeta destacada «Aprobaciones pendientes: N» con un enlace al panel. Admin → Suscripciones queda para el historial y las suscripciones activas.

Orden recomendado: fase 1 → fase 2 → fase 3. Cada fase solo añade; no quita lo anterior.

## Pantalla de Admin → Fases

![Admin → Fases](capturas/admin-fases.png)

## Pruebas automáticas por fase

| Archivo | Qué prueba |
|---|---|
| `e2e/fase1.spec.ts` | Registro → Mi ficha con foto → recargar la conserva; Calendario y Pagos «Próximamente»; cupo lleno impide registrar y el admin lo restaura |
| `e2e/fase2.spec.ts` | Solicitud → aceptar (con suscripción) → calendario → cumplido → factura → pagada; suscripción por transferencia: datos de demostración → comprobante «En revisión» → admin marca pagada → «Suscripción activa» |
| `e2e/inicio.spec.ts` | Inicio «Vitalidad» → Comenzar → Nutricionista. Con la fase 3 apagada no hay Psicólogo y `/psicologia` muestra el candado. Con la fase 3 encendida: Psicólogo → video → Empezar → 6 tarjetas → «Contactar» abre WhatsApp (`wa.me`); deja la fase 3 como estaba |
| `src/pages/DeportesPage.test.tsx` | «Conectar con un nutricionista» lleva a `/nutricion` |
| `e2e/fase3.spec.ts` | Reseñas de lugar y nutricionista → promedio → reporte PDF → Datos de lugares |
| `e2e/citas-chat.spec.ts` | Psicólogos con cuenta: pedir cita con suscripción, aprobar con hora y mensaje, chat de ida y vuelta, aprobación automática, rechazo con el chat cerrado, acceso negado a una cita ajena, aprobación de un psicólogo por la administración |

Las pruebas dejan la fase que usan encendida o apagada como la encontraron, según el caso (fase 1 encendida y 2 y 3 apagadas al final de cada archivo).
