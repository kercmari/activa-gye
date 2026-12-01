# Ronda 17: «Guía de hoy» dentro del registro diario (plan)

> Ejecución: `work/ronda17.sh`. Haiku implementa, opus revisa. Cada fase dura como máximo 20 minutos y los agentes trabajan en paralelo. Nunca push, deploy ni nube.

**Pedido de la dueña (01/12/2026):** la pestaña Guía ya no va. Se unifica con el chequeo diario como una sección de guía diaria.
**Opción elegida:** «Consejo del día en el registro».
**Reemplaza** la sección 4 (columna lateral) de `docs/superpowers/specs/2026-11-30-ingredientes-y-avance-del-dia-design.md`.

## Qué cambia (textos EXACTOS)

### 1. Fuera la pestaña y la columna
- La barra de Mi plan (`BottomNav`) queda con 3 pestañas: **Hoy, Progreso y Agenda**.
  - `PlanTab` pierde `'guia'`.
  - `PlanShell` ya no marca nada en `/guia`.
  - En celular, la grilla queda de 3 columnas.
- Se borran `src/components/guide/GuiaSemanal.tsx` y su test.
- Hoy y Agenda vuelven a una sola columna, sin el `lg:grid-cols-3`.
- La página pública `/guia` NO se borra: se llega a ella desde «Ver toda la guía». Su «volver» sigue igual.
- Si nada usa `consejosDeLaSemana`, se borra junto con su test.

### 2. «Guía de hoy» en el registro diario (`src/pages/plan/HoyPage.tsx`)
- Dentro de la sección `registro-titulo`, debajo de `CheckinCard`, va el componente nuevo `GuiaDelDia`.
- Se monta solo cuando la semana ya cargó, para que no parpadee, igual que en la ronda 13.
- Aparece siempre que aparezca el registro de hoy.

### 3. Componente `src/components/guide/GuiaDelDia.tsx`
- Firma: `export default function GuiaDelDia({ dia }: { dia: number })`.
- Carga `repo.listGuide()`. Con un error muestra `ErrorState` con «Reintentar». Sin entradas publicadas no pinta nada. Mientras carga muestra `Loading` con «Cargando la guía de hoy…».
- Contenido de la tarjeta (`rounded-[1.75rem] bg-white p-6 shadow`):
  - Eyebrow **«Guía de hoy · Día {dia}»**, con el ícono `BookOpen`.
  - UN consejo con ícono de categoría, título y resumen.
  - Botón que despliega Sí / Evita / Pasos. Se reutiliza el `ConsejoCompacto` actual: se mueve a `src/components/guide/ConsejoCompacto.tsx` como export default, sin cambiar su comportamiento ni sus textos.
  - Enlace **«Ver toda la guía»** → `/guia`.
  - Nota **«Contenido general; no reemplaza a tu nutricionista.»**.

### 4. Modelo (`src/components/guide/guideModel.ts`)
- `export function diaDelPlan(startedOn: string | null, today: string): number`. Devuelve `floor((hoy − inicio) / 1 día) + 1`, mínimo 1. Sin `startedOn` devuelve 1.
- `export function consejoDelDia(entries: GuideEntry[], dia: number): GuideEntry | null`. Toma las publicadas ordenadas por `sort` y devuelve `publicadas[(dia - 1) % total]`, o `null` si no hay ninguna.
- Si `semanaDelPlan` queda sin uso, se borra junto con su test.

## Fases
| Fase | Agentes (paralelo) | Qué |
|---|---|---|
| R1 | **XJ1** ‖ **XJ2** (haiku) | XJ1 `[guia][hoy]`: puntos 2, 3 y 4, mover `ConsejoCompacto`, quitar la columna de Hoy Y de Agenda, borrar `GuiaSemanal` y sus funciones sin uso, más los Vitest. XJ2 `[nav][e2e][docs]`: punto 1 en `BottomNav`/`PlanShell` con sus tests, e2e (`navegacion.spec.ts`, `semana.spec.ts`, `guia.spec.ts` y los que busquen «Consejos de esta semana» o la pestaña «Guía» de Mi plan) y docs (`FASES.md`, `docs/entrega/**`). |
| R2 | — | gates + `db reset`/`test db` + e2e completa |
| R3 | **RJ1** ‖ **RJ2** (opus) | RJ1 código y pruebas; RJ2 pantallas 360/1280 |
| R4 (si DO NOT SHIP) | **XJ3** → e2e → **RJ3** | arreglos (hasta 2 vueltas) |

Sin SQL en esta ronda.
