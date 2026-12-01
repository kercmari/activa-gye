# Ronda 15: arreglos de Pagos (plan)

> Ejecución: `work/ronda15.sh`. Haiku implementa, opus revisa. Cada fase dura como máximo 20 minutos y los agentes trabajan en paralelo. Nunca push, deploy ni nube.

**Diseño:** `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md` (manda). Esta ronda arregla los dos non-blocking de RB1 y RB2 que pidió la dueña.

## Qué se arregla
1. **El nombre del nutricionista sale de la asignación real.**
   - Con la suscripción `activa`, `my_patient_subscription()` devuelve `nutritionist_id` y `nutritionist_name` de la `care_requests` `aceptada` del paciente (la más reciente). Si no tiene ninguna, devuelve `null`, y Pagos muestra «Nutricionista: por asignar».
   - Con la suscripción `pendiente`, sigue devolviendo el elegido (`patient_subscriptions.nutritionist_id`).
   - En `mark_invoice_paid`, cuando el elegido ya no tiene cupo o ya no es nutricionista y se crea la solicitud abierta, se pone `patient_subscriptions.nutritionist_id = null`. El dato queda fiel.
2. **Renovar con el nutricionista propio aunque esté lleno.** Al contar el cupo, `list_available_nutritionists()` excluye la aceptada del propio paciente (`c.patient_id <> auth.uid()`), igual que `choose_patient_plan`. Su nutricionista actual aparece en la lista si el paciente ocupa ese cupo.

## Fases
| Fase | Agentes (paralelo) | Qué |
|---|---|---|
| R1 | **XC1** ‖ **XC2** (haiku) | XC1 `[sql]`: migración `20261201000026_arreglos_pagos.sql` (puntos 1 y 2, cada función copiada ENTERA de la 25) + pgTAP `supabase/tests/22_arreglos_pagos.sql`. XC2 `[datos][paciente]`: mock igual a la base (puntos 1 y 2; concepto «<plan> – 1 mes»; `FASE_NO_ACTIVA` en `choosePatientPlan`/`listAvailableNutritionists` con fase 2 apagada) + Vitest de PagosTab «por asignar» y nombre real. |
| R2 | — | gates + `db reset`/`test db` + e2e completa |
| R3 | **RC1** ‖ **RC2** (opus) | RC1 base; RC2 código, mock y pantallas |
| R4 (si DO NOT SHIP) | **XC3** → e2e → **RC3** | arreglos (hasta 2 vueltas) |

## pgTAP 22 (mínimo)
- Elegido lleno al aprobar: `nutritionist_id` queda null, `my_patient_subscription` devuelve `nutritionist_name` null y hay una solicitud abierta.
- Luego otro nutricionista acepta desde la bolsa (`accept_care_request`): `my_patient_subscription` devuelve su nombre.
- Elegido con cupo: el nombre es el del elegido.
- Paciente con nutricionista propio de cupo 1, lleno por él: aparece en su `list_available_nutritionists`. Otro paciente no lo ve.
- Pendiente: devuelve el elegido.

## Después (solo con OK de la dueña)
Migración 26 en la nube, build y deploy.
