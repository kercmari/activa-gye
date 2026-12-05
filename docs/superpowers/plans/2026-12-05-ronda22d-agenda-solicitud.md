# Ronda 22d — Desde la Agenda, pedir al nutricionista para el día elegido (plan)

> Ejecución: `work/ronda22d.sh`. Haiku implementa (XL1 ‖ XL2), opus revisa (RM8 ‖ RM9), ≤ 20 min por fase. Nunca push, deploy ni nube. Sin migraciones: usa las RPC de la ronda 22.

Pedido de la dueña (05/12/2026, sobre la captura de la Agenda con días cerrados): «cuando alguien selecciona el día pueda elegir al nutricionista o enviar una solicitud al nutricionista; las solicitudes estarán todas en una sección arriba, en un ítem del menú, y poder ver qué respuesta dio el profesional».
El menú «Solicitudes» (`/solicitudes`), el hilo `/solicitudes/:id` y la respuesta del profesional YA existen (ronda 22). Falta la entrada desde el día de la Agenda.

## Qué construir
Componente nuevo `src/components/plan/SolicitudDelDia.tsx`:
```ts
export default function SolicitudDelDia({ dia }: { dia: string /* AAAA-MM-DD */ }): JSX.Element
```
`<section aria-labelledby=…>` con `h3` **«Pedir a tu nutricionista para este día»**. Carga `repo.getMyCareRequest()` (cargando / error con «Reintentar»).
- **Con nutricionista** (`status === 'aceptada'`, o `status === 'abierta'` con `nutritionist_id !== null`):
  - `TextArea` label **«Mensaje para tu nutricionista»**, hint «Cuéntale qué necesitas para este día.», 10–1000 caracteres (error **«Escribe entre 10 y 1000 caracteres.»**).
  - Botón **«Enviar solicitud»** → `repo.sendCareMessage(solicitud.id, \`Para el ${fechaLarga(dia)}: ${texto}\`)` → `navigate(\`/solicitudes/${solicitud.id}\`)`. Error del servidor en `role="alert"`; botón deshabilitado mientras envía («Enviando…»).
- **Sin nutricionista** (sin solicitud, o abierta sin dirigir, o finalizada/cancelada):
  - Texto **«Elige a tu nutricionista y cuéntale qué necesitas para este día.»**
  - Botón **«Elegir nutricionista»** → muestra debajo `<VitrinaNutricionistas mensajeInicial={\`Para el ${fechaLarga(dia)}: \`} />`.
- Siempre: enlace **«Ver mis solicitudes»** → `/solicitudes`.

`fechaLarga(iso)` («Lunes, 8 de diciembre de 2026»): mover `longDate` de `AgendaPage.tsx` a `src/components/plan/fechasPlan.ts` como `export function fechaLarga(iso: string): string` y usarla en los dos lados (misma salida que hoy).

Props nuevas, opcionales y compatibles:
- `VitrinaNutricionistas({ nota?, mensajeInicial?: string })` → la pasa a `SolicitarNutricionista`.
- `SolicitarNutricionista({ nutri, onDone, mensajeInicial?: string })` → valor inicial del mensaje; el cursor al final del texto.

En `AgendaPage.tsx`, debajo de `renderDay()` en «Actividades del día», muestra `<SolicitudDelDia key={selected} dia={selected} />` SOLO si: fase 2 encendida, `subActive`, el día elegido NO tiene plan del nutricionista (`!plan`), NO es un día cerrado de la semana gratis (`!lockedDates.has(selected)`) y `selected >= today`. En cualquier otro caso nada cambia (sin suscripción sigue el `Paywall`; con la fase 2 apagada nada nuevo).

## Lo que no debe pasar
- Con la fase 2 apagada o sin suscripción activa, ningún botón nuevo.
- Días pasados, días con plan o días cerrados: sin el bloque.
- Ningún cambio en `/solicitudes`, el hilo, la vitrina de `ProfesionalesTab` (sin `mensajeInicial` se comporta igual), recetas, `Paywall`.
- Sin scroll horizontal a 360 px.

## Fases
| Fase | Agentes | Qué |
|---|---|---|
| R1 | **XL1** ‖ **XL2** (haiku) | XL1: `SolicitudDelDia.tsx` + test, `fechasPlan.ts`, `AgendaPage.tsx` (+ test si existe), props de `VitrinaNutricionistas`/`SolicitarNutricionista` + tests · XL2: e2e `e2e/agenda-solicitud.spec.ts` con los textos EXACTOS de arriba |
| R2 | — | unión + gates + e2e completa |
| R3 | **RM8** ‖ **RM9** (opus) | RM8 código, datos y pruebas · RM9 pantallas 360/1280 |
| R4 (si DO NOT SHIP) | arreglos XL3 ‖ XL4, re-revisión RM10 ‖ RM11 | hasta 2 vueltas |
