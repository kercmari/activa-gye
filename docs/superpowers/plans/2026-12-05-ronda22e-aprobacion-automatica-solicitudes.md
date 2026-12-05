# Ronda 22e — «Aprobación automática» también para las solicitudes de nutricionista (plan)

> Ejecución: `work/ronda22e.sh`. XL5 ‖ XL6 (haiku), RM12 ‖ RM13 (opus), ≤ 15 min por fase. Nunca push, deploy ni nube.

Pedido de la dueña (05/12/2026): la aprobación automática de la ronda 21 (hoy solo para citas) debe servir también cuando un paciente pide un nutricionista (`request_nutritionist`, ronda 22). **Sigue APAGADA por defecto** (`profiles.auto_approve default false`, sin cambio). La dueña probará: aprobar una a mano y luego activar el interruptor.

## 1. SQL — `supabase/migrations/20261205000033_aprobacion_automatica_solicitudes.sql` (XL5)
- `alter table public.care_request_messages add column if not exists is_auto boolean not null default false;`
- Función interna nueva `public.auto_accept_care_request(p_id uuid, p_nutri uuid) returns boolean` (security definer, `revoke all … from public, anon, authenticated`: solo la llaman otras funciones). Hace lo de `accept_care_request` (última versión, migración 31) pero con `p_nutri` en lugar de `auth.uid()`: mismo cupo (suscripción vigente con `patient_quota` + `for update`, o `pg_advisory_xact_lock` + `nutri_patient_quota`). Si el cupo está lleno o la solicitud ya no está `abierta` dirigida a `p_nutri`, devuelve `false` SIN error y no cambia nada. Si acepta: `status='aceptada'`, `accepted_at=now()`, devuelve `true` (el trigger de aceptación existente avisa al paciente, como hoy).
- `request_nutritionist` (copia ENTERA de la migración 31, mismo comportamiento) + al final, antes de `return`: si el nutricionista tiene `auto_approve = true` y `auto_reply is not null` y `phase_on(2)`, llama `auto_accept_care_request(v_id, p_nutritionist)`; si devuelve `true`, inserta en `care_request_messages` (`sender_id = p_nutritionist`, `body = auto_reply`, `event = 'aceptada'`, `is_auto = true`, `created_at = now() + interval '1 millisecond'` para que quede después del mensaje del paciente).
- `list_care_messages` (copia de la 31) agrega `'is_auto', m.is_auto` a cada mensaje.
- pgTAP `supabase/tests/29_aprobacion_automatica_solicitudes.sql`: apagado por defecto (perfil nuevo `auto_approve = false`); apagada → la solicitud queda `abierta`; encendida → `aceptada`, mensaje `aceptada` con `is_auto` y el texto de `auto_reply`, orden después del de la paciente, aviso al paciente sin duplicar; encendida con cupo lleno → queda `abierta` sin error; otro nutricionista con la suya encendida no afecta; `auto_accept_care_request` no ejecutable por `authenticated` ni `anon`; `list_care_messages` trae `is_auto`; citas (ronda 21) siguen igual.

## 2. Datos y pantallas (XL6)
- `src/data/types.ts`: `CareMessage.is_auto: boolean`. `src/data/supabase/*`: mapeo (`is_auto ?? false`). Mock (`src/data/mock/**`): `requestNutritionist` aplica la misma regla (encendida y con respuesta → aceptada + mensaje automático `is_auto: true`; cupo lleno → abierta).
- `ChatSolicitud` (`src/components/solicitudes/ChatSolicitud.tsx`): un mensaje con `is_auto` muestra la etiqueta **«Respuesta automática»** (mismo estilo que en el chat de citas).
- `AprobacionAutomatica` (`src/components/citas/AprobacionAutomatica.tsx`): con rol nutricionista, debajo del interruptor el texto **«También acepta sola las solicitudes de pacientes que te elijan, si tienes cupo.»** Con rol psicólogo, nada nuevo. El interruptor sigue apagado por defecto.
- Vitest de cada cosa.

## Lo que no debe pasar
- Que algo quede aceptado con el interruptor apagado, o sin `auto_reply`.
- Superar el cupo del nutricionista.
- Cambiar el comportamiento de citas, de la bolsa sin dirigir, de `respond_care_request` o del valor por defecto.
