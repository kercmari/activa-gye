# Manual de uso (VITGO)

Guía corta para usar la plataforma según el rol. Cada sección dice qué fase la enciende (ver [`FASES.md`](FASES.md)); con una fase apagada sus pantallas no aparecen.

> **Importante:** la cuenta de transferencia que se muestra en la plataforma es **de demostración**. No es una cuenta real. Antes de cobrar de verdad, hay que cambiarla en una sola constante: `CUENTA_DEMO` en `src/components/plan/DatosTransferencia.tsx`. Los precios de los planes se cambian en **Admin → Planes**.

## Pagos y Suscripciones (fase 2)

### Para la paciente: elegir plan y pagar

Se hace en **Mi panel → Pagos** (o en la suscripción de tu plan). Tiene dos pasos:

1. **Elige tu plan.** Cada plan muestra su lista de beneficios.
   - **Gratis** ($0): tu semana gratis. No crea cobro. El botón «Ir a mi semana» te lleva a tu calendario.
   - **Plan básico** (precio inicial $25 al mes, **2 consultas** al mes) y **Plan avanzado** (precio inicial $40 al mes, **4 consultas** al mes). Pulsa «Elegir este plan».
2. **Paga y envía tu comprobante.**
   - Paga por transferencia o depósito con los **datos de transferencia de demostración** (banco, cuenta, titular y RUC; cada número tiene su botón «Copiar»).
   - En **Mi panel → Pagos** sube la **foto o el PDF del comprobante** (hasta 5 MB) y escribe su **número** (de 4 a 100 caracteres). Pulsa «Enviar comprobante».
   - Queda el estado **«En revisión»**, con el archivo enviado («Ver comprobante») y el número.

Mientras esperas, no hace falta hacer nada más. Cuando la administradora confirme el pago, tu plan se activa con sus consultas y se desbloquean los días de tu calendario.

### Para la paciente: pedir tu nutricionista

Con el plan activo, ve a **Mi panel → Profesionales**, en «Tu nutricionista» (o usa la vitrina **«Elige tu nutricionista»**):

1. Elige un nutricionista con cupo. Si dice «Sin cupo por ahora», no se puede elegir.
2. Pulsa **«Solicitar»** y escribe un mensaje de 10 a 1000 caracteres con lo que quieres lograr o el detalle de tu problema.
3. Pulsa **«Enviar solicitud»**. Llegas a tu chat de la solicitud.

El nutricionista acepta o rechaza con un mensaje. Si rechaza, puedes pedir a otro. Todo el hilo se ve en **Solicitudes** (menú de arriba), que lista a todos los profesionales que pediste. **No es tiempo real**: el chat se actualiza al abrir la página y con «Actualizar».

### Tus consultas

Una **consulta** es una cita con tu nutricionista o con tu psicólogo.

- Se descuenta **al pedir la cita**. Verás «Te quedan X de Y consultas · vence el …» en Mi panel → Pagos.
- Si el profesional **rechaza** o **cancelas** la cita, la consulta **vuelve**.
- Con 0 consultas, no puedes pedir cita: verás «Ya usaste las consultas de tu plan este mes.» y el enlace «Ver planes».
- Las **recetas** ya no tienen límite; el nutricionista entrega las que necesites.

### Para la administradora: aprobar pagos

Se hace en **Admin → Aprobaciones**, en la sección **«Suscripciones por aprobar»**. Cada solicitud pendiente muestra:

- el plan y el monto;
- el número de comprobante;
- el botón **«Ver comprobante»**, que abre el archivo en una pestaña nueva con un enlace que caduca en 10 minutos;
- el botón de aprobar.

Revisa el comprobante contra la cuenta de la transferencia y, si coincide, pulsa aprobar. Al aprobar, el plan se activa con sus consultas. El paciente pide su nutricionista después, con un mensaje; ese nutricionista acepta o rechaza (ver [`MANUAL-ADMIN-SOLICITUDES.md`](MANUAL-ADMIN-SOLICITUDES.md) para cómo responde la administración). El nutricionista no ve el comprobante: solo lo ve la administradora y el paciente.

### Qué no hace esta versión

- No hay pago con tarjeta: aparece como «próximamente».
- No hay conciliación automática con el banco: la confirmación es manual.
- Los datos de la cuenta son de demostración hasta que se cambien en `CUENTA_DEMO`.
