# Ronda 9 — dejar ordenado lo hecho en la reunión del 28-29/11 (plan)

> Ejecución: `work/ronda9.sh` (cadena de la dueña: haiku implementa, opus revisa, ≤ 20 min por fase, 2 agentes en paralelo por fase, worktrees `activa-gye-wt/<id>`). Nunca push, deploy ni nube desde la cadena.

**Goal:** revisar con opus lo que se hizo directo en la reunión (semana gratis siempre, pagos por transferencia), completar lo pendiente (comprobante visible para la admin, pruebas que faltaron, documentos) y dejar todo listo para un único despliegue con OK de la dueña.

**Diseño:** `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md` (manda sobre el de 24/11 en pagos) y `docs/superpowers/specs/2026-11-29-inicio-vitalidad-psicologia-design.md`.

**Commits ya en main que se revisan:** `fa34368` (migración 19 semana gratis siempre), `0d16ab2` (transferencia), `bd0216c` (inicio Vitalidad + Psicología; ya revisado por opus ×2, arreglos aplicados).

## Fases

| Fase | Agentes (paralelo) | Qué |
|---|---|---|
| R1 | **XN1** haiku ‖ **XN2** haiku | XN1 `[sql][admin]`: migración 20 + pgTAP 16: `admin_subscriptions_overview()` devuelve `payment_reference` e `invoice_status`; Admin → Suscripciones los muestra («Comprobante: …», insignia «En revisión»). XN2 `[web][e2e][docs]`: prueba Vitest de Deportes → `/nutricion`; e2e `inicio.spec.ts` (Comenzar → #servicios → Psicólogo → video y Empezar → 6 tarjetas); e2e del flujo paciente de transferencia en `fase2.spec.ts`; `FASES.md` y `PENDIENTES-Y-PROXIMOS-PASOS.md` al día. |
| R2 | — | gates + `db reset`/`test db` + e2e completa sobre main |
| R3 | **RN1** opus ‖ **RN2** opus | RN1: base y seguridad (migraciones 19 y 20, `mark_invoice_paid`/`report_invoice_paid`, nadie salvo admin activa, gates, e2e). RN2: pantallas a 360 y 1280 (inicio, Psicología, Nutrición, Suscripción con transferencia, Pagos, Admin → Suscripciones, candado día 8+). |
| R4 (si DO NOT SHIP) | **XN3** haiku → e2e → **RN3** opus | arreglos y re-revisión (hasta 2 vueltas) |

## Interfaces (XN1, exactas)
- `admin_subscriptions_overview()` — cada fila de `pending` y `active` suma `payment_reference text|null` e `invoice_status text` ('pendiente'|'reportada'|'pagada'|'anulada') de la factura elegida (la misma `invoice_id` que ya devuelve). Nada más cambia; sigue `SOLO_ADMIN` para no admin.
- `src/data/types.ts`: el tipo de fila de la vista de suscripciones de la admin suma `payment_reference: string | null; invoice_status: InvoiceStatus`. El mapeo en `src/data/supabase/*` y el mock (`src/data/mock/*`) los rellenan.

## Después de la cadena (solo con OK de la dueña)
1. Aplicar la migración 20 en la nube (`npx supabase db query --remote --yes -f …`) y comprobar con `--read-only`.
2. Build con `.env.nube`, `wrangler deploy`, `git push origin main`.
