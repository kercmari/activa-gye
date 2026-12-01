# Ronda 16: botón «Suscribirme» claro (plan)

> Ejecución: `work/ronda16.sh`. Espera a que termine `work/ronda15.sh`. Haiku implementa y opus revisa. Cada fase dura como máximo 20 minutos y los agentes trabajan en paralelo. Nunca push, deploy ni nube.

**Pedido de la dueña (01/12/2026):** «no veo el botón de suscripción de forma clara».
**Diseño base:** `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`.

## Qué cambia (textos EXACTOS)

Todo es de fase 2. Con la fase 2 apagada no se ve ningún botón ni etiqueta de suscripción.

### 1. Tarjetas de planes (`src/components/pagos/PlanesYPago.tsx`)
- En Plan básico y Plan avanzado, el botón dice **«Suscribirme»** (antes «Elegir este plan»).
  - Variante `primary` (naranja), a lo ancho de la tarjeta (`w-full`).
  - Pegado abajo (`mt-auto`), para que los botones de las 3 tarjetas queden a la misma altura.
- La tarjeta del plan de mayor precio lleva una etiqueta **«Recomendado»** arriba y un borde naranja (`ring-2 ring-brand-orange`).
- Gratis conserva «Ir a mi semana» (`secondary`), también a lo ancho y abajo.
- Nombre accesible de los botones: «Suscribirme al <nombre del plan>». Las pruebas lo encuentran así.

### 2. Mi panel (`src/pages/panel/MiPanelPage.tsx`)
- La pestaña `pagos` pasa a llamarse **«Suscripción y pagos»**. El id y la URL `?tab=pagos` no cambian.
- Bajo la tarjeta naranja «Mi semana gratis» va una franja blanca (`rounded-[1.75rem] bg-white p-6 shadow`):
  - texto «¿Quieres seguir con un nutricionista? Elige tu plan y suscríbete.»;
  - botón naranja **«Suscribirme»**, que abre la pestaña «Suscripción y pagos» y hace scroll a ella.
- La franja solo aparece si el paciente NO tiene una suscripción activa vigente (`repo.getMyPatientSubscription()`; activa con `current_period_end` futuro). Con una pendiente dice «Tienes una solicitud en revisión» y el botón «Ver mi solicitud». Mientras carga o si hay error, no se pinta nada.

### 3. Mi plan → Hoy (`src/pages/plan/HoyPage.tsx`)
- Arriba, debajo del encabezado y antes del contenido del día, va un botón naranja **«Suscribirme»** que lleva a `/mi-panel?tab=pagos`. Usa la misma regla de visibilidad que el punto 2.
- Lo que ya existe al terminar la semana («Suscribirme para seguir») se queda.

## Fases
| Fase | Agentes (paralelo) | Qué |
|---|---|---|
| R1 | **XD1** ‖ **XD2** (haiku) | XD1 `[planes]`: punto 1 + sus Vitest. XD2 `[panel][hoy]`: puntos 2 y 3 + Vitest + e2e que nombran la pestaña «Pagos» del panel del paciente (`e2e/*.spec.ts`, `e2e/helpers.ts`). |
| R2 | — | gates + `db reset`/`test db` + e2e completa |
| R3 | **RD1** ‖ **RD2** (opus) | RD1 código y pruebas; RD2 pantallas 360/1280 |
| R4 (si DO NOT SHIP) | **XD3** → e2e → **RD3** | arreglos (hasta 2 vueltas) |

Sin SQL en esta ronda.
