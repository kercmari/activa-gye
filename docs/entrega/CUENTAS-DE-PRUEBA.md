# Cuentas de prueba

Estas cuentas son **solo para la base de datos local** (la que corre en tu computadora con `npx supabase start`). Se crean al ejecutar `npx supabase db reset`, junto con los lugares.

**No existen en la nube.** La base publicada solo tiene los lugares (ver [`PUESTA-EN-MARCHA.md`](PUESTA-EN-MARCHA.md), paso 4). Las contraseñas de abajo son conocidas por cualquiera que lea este archivo, así que no sirven para nada real y no deben usarse en la página publicada.

| Rol | Correo | Contraseña | Qué se ve |
|---|---|---|---|
| Admin (dueña, con Fases) | `admin@activagye.test` | `ActivaAdmin2026!` | Nombre «Administración Activa GYE». Panel de administración, cambio de roles de otras cuentas (no puede cambiar el suyo), Admin → Aprobaciones y Admin → Fases (solo esta cuenta tiene el permiso `manages_phases`). |
| Admin (sin Fases) | `admin2@activagye.test` | `ActivaAdmin2026!` | Nombre «Administración 2 (sin fases)». Igual que la admin, pero **no ve Fases** y no puede cambiar las fases ni el cupo (la base responde `SOLO_DUENA`). Sí ve y hace Aprobaciones, suscripciones, planes, lugares y usuarios. |
| Nutricionista | `nutri@activagye.test` | `ActivaNutri2026!` | Nombre «Nutricionista de prueba». Tablero, bolsa de solicitudes y pacientes. |
| Paciente | `usuario@activagye.test` | `ActivaUser2026!` | Nombre «Usuario de prueba». Fecha de nacimiento 10/05/2000 y progreso de peso de las últimas semanas. |
| Paciente (semana gratis) | `semana@activagye.test` | `ActivaSemana2026!` | Nombre «Paciente semana demo». Semana gratis completada (días 1–7 con chequeo) y muro de suscripción para el día 8. |
| Psicólogo (aprobado) | `psicologo@activagye.test` | `ActivaPsico2026!` | Nombre «Psicología de prueba», especialidad «Psicología clínica», 6 años de experiencia. Ya está aprobado: entra a `/psico` y aparece en la vitrina de `/psicologia` (con la fase 3 encendida). Sirve para probar las citas y el chat desde el lado del profesional. |

Notas para probar:

- Para ver el panel del paciente (ficha, calendario, pagos), entra con la cuenta de paciente.
- Para ver el panel del nutricionista, entra con la cuenta de nutricionista.
- Un registro nuevo crea una cuenta con rol paciente. Si se registra como «Soy psicólogo» (fase 3), la cuenta queda pendiente hasta que la administración la apruebe en Admin → Aprobaciones (ver [`MANUAL-ADMIN-PSICOLOGOS.md`](MANUAL-ADMIN-PSICOLOGOS.md)).
- Al empezar, solo la fase 1 está encendida. Enciende la 2 o la 3 desde Admin → Fases para probarlas (con la cuenta `admin@activagye.test`; la de `admin2` no ve esa pantalla).
- Para probar que una admin sin permiso no ve Fases, entra con `admin2@activagye.test`: el menú no la muestra y `/admin/fases` responde «No tienes acceso».
