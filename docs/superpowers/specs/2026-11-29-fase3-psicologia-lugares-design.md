# Fase 3: Psicología + los 300 lugares con datos — diseño (29/11/2026)

Pedido de la dueña: «la fase 3 queda la parte de psicología y la sección de video y elegir al psicólogo para contactar y se derivará al wa.me; agrégalo al check de fase 3 para que cuando la active se entregue junto con los 300 datos que deben estar llenos».

## Decisiones (de la dueña)
- **Psicología es Fase 3.** Con la fase 3 apagada no se ve nada de Psicología (regla de fases: sin enlaces, sin tarjetas, sin «Próximamente»); `/psicologia` abierto a mano muestra el `PhaseGate` con salida al inicio.
- **Contactar → WhatsApp sin número fijo:** `https://wa.me/?text=<mensaje>` con el mensaje «Hola, quiero agendar una cita con <nombre> (psicólogo/a de VITGO).» (`encodeURIComponent`), en pestaña nueva (`target="_blank" rel="noopener noreferrer"`). Nunca un número inventado (podría ser de una persona real). Cuando la dueña tenga el número de VITGO se cambia en una sola constante.
- **Los 300 lugares se llenan con datos referenciales marcados:** precio, horario y servicios típicos según el deporte del lugar, solo donde hoy están vacíos (no se pisa lo que ya existe), y se muestran con la nota «Dato referencial · confirma con el lugar» mientras `verified_at` sea nulo. Cuando la admin guarda un lugar en Admin → Datos de lugares, `verified_at = now()` y la nota desaparece.
- **Check de fase 3 en Admin → Fases:** bajo la casilla de Fase 3, una lista «Antes de encender la fase 3» con: lugares con precio X/300, con horario Y/300, con servicios Z/300 (verde si completo), verificados por la admin N/300, y «Psicología: 6 perfiles de demostración, contacto por WhatsApp». El texto de la casilla nombra Psicología.

## Tabla de datos referenciales (exacta)
Deporte del lugar = el primero de esta lista que tenga en `place_sports`; sin deporte → `otras`.

| deporte | price_from | price_note | horario (`hours`, formato del esquema) | services |
|---|---|---|---|---|
| natacion | 35 | «Plan mensual desde $35 (referencial)» | lun–sáb 06:00–20:00, dom 08:00–14:00 | piscina, duchas, casilleros, entrenador |
| gimnasios | 25 | «Plan mensual desde $25 (referencial)» | lun–vie 06:00–22:00, sáb 07:00–18:00, dom 08:00–14:00 | duchas, casilleros, entrenador, parqueo |
| funcional | 35 | «Plan mensual desde $35 (referencial)» | lun–vie 06:00–21:00, sáb 07:00–13:00 | entrenador, clases_grupales |
| boxeo | 30 | «Plan mensual desde $30 (referencial)» | lun–vie 07:00–21:00, sáb 08:00–13:00 | entrenador, clases_grupales |
| yoga | 40 | «Plan mensual desde $40, clase suelta $8 (referencial)» | lun–sáb 07:00–20:00 | clases_grupales |
| baile | 30 | «Plan mensual desde $30 (referencial)» | lun–vie 16:00–21:00, sáb 09:00–13:00 | clases_grupales |
| colectivos | 20 | «Alquiler de cancha por hora desde $20 (referencial)» | lun–dom 08:00–23:00 | parqueo |
| otras | 10 | «Desde $10 por visita (referencial)» | lun–sáb 08:00–20:00 | parqueo |

## Lo que no debe pasar
- Psicología visible con la fase 3 apagada (inicio, menú, enlaces).
- Un dato referencial mostrado sin su nota.
- Pisar precio, horario o servicios que ya estaban cargados.
- Un enlace de WhatsApp con número.
- Precios u horarios visibles con la fase 3 apagada (regla existente de la ronda 6).
