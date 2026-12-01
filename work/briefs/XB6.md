# XB6 — IMPLEMENTADOR (haiku) — textos, documentación y fase 2 apagada
**Reporte:** `work/out/XB6/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XB6: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-01-ronda14-pagos.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md` (manda); `docs/superpowers/specs/2026-11-24-recetas-planes-suscripcion.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `src/components/plan/DatosTransferencia.tsx` + test, `FASES.md`, `docs/entrega/**`. NADA de `src/components/pagos/**`, `src/components/panel/**`, `src/pages/**`, `e2e/**`, `supabase/**`, `src/data/**`. **No hagas `db reset`**.

## Qué construir
1. `DatosTransferencia`, lista de pasos: paso 2 «En **Mi panel → Pagos** sube la foto o el PDF del comprobante y escribe su número.»; paso 3 «La administradora confirma el pago y se activa tu plan con tu nutricionista.». La etiqueta «Datos de demostración» se queda.
2. Vitest de `DatosTransferencia`: textos nuevos, etiqueta de demostración, monto.
3. `FASES.md`: en fase 2, Pagos con planes (Gratis, Básico, Avanzado), elección de nutricionista y comprobante con archivo.
4. `docs/entrega/` (manual de uso): sección Pagos y Suscripciones con el flujo nuevo y el «Ver comprobante» de la admin; deja claro que la cuenta es de demostración y que los datos reales se cambian en una sola constante (`CUENTA_DEMO` en `DatosTransferencia.tsx`) y los precios en Admin → Planes.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena corre la e2e completa y las revisiones RB1 ‖ RB2.`
