# Fases de Activa GYE

Activa GYE se entrega en tres fases. Cada fase se enciende desde la base (tabla `app_settings`, una sola fila) y se cambia desde **Admin → Fases** (casillas y cupo). La base hace cumplir las fases: aunque alguien se salte la pantalla, si una fase está apagada la base rechaza la acción.

## Qué incluye cada fase

| Fase | Qué se entrega | Quién lo usa |
|---|---|---|
| **1. Ingreso y ficha** | Registro e ingreso reales (Supabase). Panel del paciente con su **ficha inicial**: nombre, fecha de nacimiento (muestra la edad), género, peso, estatura y una **foto de cuerpo entero** (estado inicial, con consentimiento). Pestañas «Calendario y progreso» y «Pagos» visibles pero bloqueadas con «Próximamente». **Cupo de pacientes** (límite configurable). Lugares deportivos guardados en la base. | Paciente, admin |
| **2. Nutricionista** | El paciente **solicita nutricionista**; los nutricionistas ven la bolsa de solicitudes y el primero que la **acepta** la atiende (como Uber). Panel del nutricionista: **tablero**, **notificaciones**, **ficha de seguimiento** de cada paciente, **calendario** del plan (el paciente marca cada día como cumplido = su progreso). **Suscripción** del nutricionista a la plataforma y **facturas** del paciente, con **pago manual** por transferencia (el admin o el nutricionista marca «pagada»). **Pagos con planes:** en Mi panel → Pagos (y en la suscripción) el paciente elige **Gratis**, **Plan básico** o **Plan avanzado**, y elige su **nutricionista**. Paga por transferencia con los **datos de transferencia de demostración** (banco y cuenta de prueba, marcados «Datos de demostración»; no son datos reales) y **sube la foto o el PDF del comprobante** (hasta 5 MB) con su número. Queda «En revisión». **Solo la administradora** activa la suscripción al marcarla pagada en Admin → Suscripciones, donde ve el nutricionista elegido y «Ver comprobante»; recién entonces se activa su plan con el nutricionista y se desbloquean los días 8 en adelante del calendario. | Paciente, nutricionista, admin |
| **3. Para todos** | **Registro abierto** (sin cupo). **Psicología** (`/psicologia`, con su video y los perfiles de demostración; «Contactar» abre WhatsApp con un mensaje prellenado, sin número). **300 lugares con datos referenciales** (precios, horarios y servicios de referencia, marcados «Dato referencial · confirma con el lugar» hasta que el lugar los verifique). **Completar datos de los lugares** (precios, horarios, servicios) con la pantalla «Datos de lugares» del admin. **Calificaciones y reseñas** (estrellas + comentario) de nutricionistas y lugares. **Reporte de progreso en PDF** (descargable desde el navegador) y **correos** de aviso enviados con **Gmail** (función `enviar-correo`; no usa Brevo). | Todos |

## Mi plan y la guía

**Mi plan** tiene tres pestañas: **Hoy**, **Progreso** y **Agenda**. No hay pestaña Guía. La guía de nutrición vive dentro del **registro diario** de Hoy, en la tarjeta **«Guía de hoy · Día N»**: muestra un consejo del día (que se despliega en Sí / Evita / Pasos) y el enlace **«Ver toda la guía»**, que abre `/guia`. Es contenido general; no reemplaza al nutricionista.

## Cómo se activa

1. Entrar como administrador (`admin@activagye.test` en la base local; ver `CUENTAS-DE-PRUEBA.md`).
2. Abrir **Admin → Fases**.
3. Marcar o desmarcar **Fase 1**, **Fase 2** o **Fase 3**, o cambiar el **cupo de pacientes** (mientras la fase 3 está apagada).
4. Pulsar **Guardar cambios**. Aparece «Cambios guardados».

Las páginas leen las fases al abrir (`get_public_settings()`). Lo que está apagado muestra «Próximamente».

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

Las pruebas dejan la fase que usan encendida o apagada como la encontraron, según el caso (fase 1 encendida y 2 y 3 apagadas al final de cada archivo).
