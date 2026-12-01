# Pagos: planes, nutricionista elegido y comprobante — diseño (01/12/2026)

Pedido de la dueña: «la parte de pago debe salir: suscribirme, las opciones Gratis, Plan básico o Plan avanzado; elegir y salir a la cuenta bancaria de Banco Guayaquil (algo falso) y permitir enviar el comprobante. Esa solicitud debe llegar al administrador; una vez aprobada se le habilita la suscripción con el nutricionista. Y también que el paciente pueda elegir el nutricionista».

Hoy `Mi panel → Pagos` muestra solo «No tienes cobros» y nada más. La suscripción vive aparte en `/mi-plan/suscripcion` con un solo plan («Seguimiento mensual» $40). El comprobante es solo un número. El paciente no elige nutricionista: se abre una solicitud y cualquiera la toma.

## Decisiones (de la dueña, 01/12/2026)
- **Planes:**
  - Gratis $0: la semana gratis, sin nutricionista.
  - **Plan básico $25/mes, 5 recetas.**
  - **Plan avanzado $40/mes, 10 recetas.**
  - Los precios se editan después en Admin → Planes.
- **Comprobante = foto o PDF (hasta 5 MB) + número de comprobante.** La administradora ve el archivo al aprobar.
- **Nutricionista elegido queda asignado directo** cuando la administradora aprueba el pago (sin que el nutricionista acepte). Solo se listan nutricionistas con cupo.

## Flujo del paciente (en `Mi panel → Pagos` y también en `/mi-plan/suscripcion`, mismo componente)

**Paso 1 «Elige tu plan»:** tres tarjetas.
- **Gratis:** «$0 · Tu semana gratis». Botón «Ir a mi semana» → `/mi-plan/hoy`. No crea cobro.
- **Plan básico** y **Plan avanzado:** salen de `listPatientPlans()`, con precio, recetas y características. Botón «Elegir este plan».

**Paso 2 «Elige tu nutricionista»:**
- Lista de nutricionistas con cupo: foto o inicial, nombre, valoración (estrellas y número de reseñas o «Sin reseñas aún») y «Cupos libres: N».
- Más la opción **«Que VITGO me asigne uno»**.
- Si no hay nutricionistas con cupo, solo aparece esa opción, con el texto «Por ahora no hay nutricionistas con cupo; VITGO te asignará uno».
- Botón «Continuar al pago», que llama `choosePatientPlan(planId, nutriId | null)`.

**Paso 3 «Paga y envía tu comprobante»:**
- `DatosTransferencia` con el monto: cuenta Banco Guayaquil de demostración, con la etiqueta «Datos de demostración».
- Debajo, el formulario de comprobante:
  - archivo: foto JPG, PNG o WEBP, o PDF, de hasta 5 MB;
  - «Número de comprobante», de 4 a 100 caracteres;
  - botón «Enviar comprobante».
- Al enviar se ve el estado «Comprobante enviado · la administradora lo revisará y activará tu plan con <nutricionista | el nutricionista que VITGO te asigne>».

**Estados en Pagos, arriba de la lista de cobros:**
- **Activa:** plan, nutricionista, «Te quedan X de Y recetas · vence el …» y botón «Cambiar o renovar plan», que abre el paso 1.
- **Pendiente sin comprobante:** paso 3 de esa factura.
- **Pendiente con comprobante («reportada»):** «En revisión», con el archivo enviado («Ver comprobante») y el número.
- **Vencida o sin plan:** paso 1.

Debajo sigue la lista de cobros existente:
- facturas de consulta con su formulario de número;
- las de suscripción, con «Ver comprobante» si tienen archivo.

Ya no queda la pestaña vacía con solo «No tienes cobros».

**Fases:** todo lo de planes y suscripción es **fase 2**.
- Con la fase 2 apagada, Pagos muestra solo la lista de cobros. El estado vacío sigue igual.
- `/mi-plan/suscripcion` muestra el `PhaseGate`.

## Llega a la administradora

En Admin → Suscripciones, cada solicitud pendiente muestra:
- el plan y el monto;
- «Nutricionista elegido: <nombre>» o «VITGO asigna»;
- el número de comprobante;
- el botón **«Ver comprobante»**, que abre el archivo en pestaña nueva con un enlace firmado de 10 minutos;
- el botón de aprobar que ya existe.

El contador de pendientes del menú admin (`usePendingCount`) ya cuenta las solicitudes; debe seguir contándolas.

## Al aprobar (`mark_invoice_paid`, rama paciente)

1. Se mantiene lo de hoy: activa 30 días y suma recetas.
2. Si la suscripción tiene `nutritionist_id` y ese usuario sigue siendo nutricionista con cupo:
   - las solicitudes `abierta` del paciente pasan a `cancelada`;
   - una `aceptada` con otro nutricionista pasa a `finalizada`;
   - se inserta una `care_requests` `aceptada` con ese nutricionista y `accepted_at = now()`, o se conserva si ya era ese.
3. Si no hay nutricionista elegido o ya no tiene cupo, pasa lo de hoy: se crea una solicitud `abierta`, que un nutricionista toma.
4. Desde ese momento, «Mi nutricionista» del paciente muestra a ese nutricionista y el tablero del nutricionista lo cuenta como paciente.

## Lo que no debe pasar
- La pestaña Pagos sin forma de suscribirse, con la fase 2 encendida.
- Un número de cuenta presentado como real: siempre lleva la etiqueta «Datos de demostración».
- Un paciente que lee o sube archivos en la carpeta de otro.
- Un comprobante visible para alguien que no sea su dueño o un admin. El nutricionista no lo ve.
- Elegir un nutricionista sin cupo, o un usuario que no es nutricionista.
- Una aprobación que deja al paciente con dos nutricionistas aceptados.
- Un cobro de $0 para el plan Gratis.
- Romper el pago por número de las facturas de consulta.
- Planes o suscripción visibles con la fase 2 apagada.
- Scroll horizontal a 360 px.

## Lo que se deja al constructor
- El diseño visual de los pasos: un indicador 1-2-3 en el estilo de la app.
- La compresión: el archivo se sube tal cual; se rechaza si pasa de 5 MB.
- Los textos de error de cada código nuevo: van en `src/data/supabase/errors.ts`.
