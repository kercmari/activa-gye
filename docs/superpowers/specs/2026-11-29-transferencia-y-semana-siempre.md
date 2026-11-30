# Pagos por transferencia y semana gratis para todos — cambio de diseño (29/11/2026)

Decisiones de la dueña durante la presentación al cliente. **Reemplazan** lo que dice `2026-11-24-recetas-planes-suscripcion.md` sobre el pago (líneas 11, 34, 151-152, 188: «solo el botón de correo», «sin datos bancarios»).

## 1. Semana gratis siempre (ya en la nube: migración 19, `fa34368`)
`assign_trial()` ya no responde `REQUIERE_NUTRICIONISTA` cuando la ficha tiene condiciones de salud o notas: todo paciente con ficha recibe su semana gratis. La nutricionista queda como opción (Fase 2).

## 2. Suscripción del paciente por transferencia (ya publicado: `0d16ab2`)
- La Fase 2 deja activos Pagos y Suscripción (en la nube la Fase 2 está encendida desde el 29/11).
- `/mi-plan/suscripcion`: botón **«Solicitar suscripción y pagar por transferencia»** → `choose_patient_plan` → aparece la tarjeta **Datos para transferencia** (`src/components/plan/DatosTransferencia.tsx`): Banco Guayaquil, cuenta de ahorros, número, titular, RUC — **datos de demostración** con su etiqueta —, botones «Copiar», íconos de medios de pago (transferencia, depósito, app del banco; tarjeta «próximamente») y **«Ya transferí: informar comprobante»** → `/mi-panel?tab=pagos`. El correo queda como enlace secundario «¿Dudas? Escríbenos por correo».
- **Mi panel → Pagos**: la factura `suscripcion_paciente` pendiente muestra los datos de transferencia y el formulario «Número de comprobante» → `report_invoice_paid` → «En revisión».
- **Solo la administradora** activa: Admin → Suscripciones → marcar pagada (`mark_invoice_paid`; con `payee_id` nulo nadie más puede). Recién entonces la suscripción queda activa y se desbloquean los días 8+ del calendario.
- El candado del día 8+ (`Paywall`) explica que suscribirse desbloquea los días y que se paga por transferencia.

## 3. Pendiente de esta ronda
- Admin → Suscripciones debe mostrar el **número de comprobante** informado y el estado de la factura («En revisión» si está `reportada`), para que la admin compare antes de marcar pagada.
- Pruebas que faltaron (Deportes → `/nutricion`, e2e de Comenzar → Psicólogo, e2e del flujo de transferencia del paciente).
- Documentos de entrega desactualizados (`FASES.md`, `PENDIENTES-Y-PROXIMOS-PASOS.md`: correos con Gmail ya funcionan; pagos por transferencia).

## Lo que no debe pasar
- Que alguien que no es admin active una suscripción de paciente.
- Que la suscripción quede activa sin que la admin marque pagada.
- Que los datos bancarios se presenten como reales (siempre «Datos de demostración»).
- Que un paciente con condiciones de salud se quede sin semana gratis.
- Que algo de Fase 2 se vea con la Fase 2 apagada.
