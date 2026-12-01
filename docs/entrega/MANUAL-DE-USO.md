# Manual de uso (VITGO)

Guía corta para usar la plataforma según el rol. Cada sección dice qué fase la enciende (ver [`FASES.md`](FASES.md)); con una fase apagada sus pantallas no aparecen.

> **Importante:** la cuenta de transferencia que se muestra en la plataforma es **de demostración**. No es una cuenta real. Antes de cobrar de verdad, hay que cambiarla en una sola constante: `CUENTA_DEMO` en `src/components/plan/DatosTransferencia.tsx`. Los precios de los planes se cambian en **Admin → Planes**.

## Pagos y Suscripciones (fase 2)

### Para la paciente: elegir plan y pagar

Se hace en **Mi panel → Pagos** (o en la suscripción de tu plan). Tiene tres pasos:

1. **Elige tu plan.**
   - **Gratis** ($0): tu semana gratis. No crea cobro. El botón «Ir a mi semana» te lleva a tu calendario.
   - **Plan básico** (precio inicial $25 al mes, 5 recetas) y **Plan avanzado** (precio inicial $40 al mes, 10 recetas). Pulsa «Elegir este plan».
2. **Elige tu nutricionista.** Verás los nutricionistas con cupo libre, con su valoración. También puedes pedir que VITGO te asigne uno. Si no hay nutricionistas con cupo, aparece solo esa opción. Pulsa «Continuar al pago».
3. **Paga y envía tu comprobante.**
   - Paga por transferencia o depósito con los **datos de transferencia de demostración** (banco, cuenta, titular y RUC; cada número tiene su botón «Copiar»).
   - En **Mi panel → Pagos** sube la **foto o el PDF del comprobante** (hasta 5 MB) y escribe su **número** (de 4 a 100 caracteres). Pulsa «Enviar comprobante».
   - Queda el estado **«En revisión»**, con el archivo enviado («Ver comprobante») y el número.

Mientras esperas, no hace falta hacer nada más. Cuando la administradora confirme el pago, tu plan se activa con el nutricionista que elegiste y se desbloquean los días de tu calendario.

### Para la administradora: aprobar pagos

Se hace en **Admin → Suscripciones**. Cada solicitud pendiente muestra:

- el plan y el monto;
- **«Nutricionista elegido: <nombre>»**, o «VITGO asigna»;
- el número de comprobante;
- el botón **«Ver comprobante»**, que abre el archivo en una pestaña nueva con un enlace que caduca en 10 minutos;
- el botón de aprobar.

Revisa el comprobante contra la cuenta de la transferencia y, si coincide, pulsa aprobar. Al aprobar, el nutricionista elegido queda asignado directo, sin que él tenga que aceptar. El nutricionista no ve el comprobante: solo lo ve la administradora y el paciente.

### Qué no hace esta versión

- No hay pago con tarjeta: aparece como «próximamente».
- No hay conciliación automática con el banco: la confirmación es manual.
- Los datos de la cuenta son de demostración hasta que se cambien en `CUENTA_DEMO`.
