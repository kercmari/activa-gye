# XN1 — IMPLEMENTADOR (haiku) — comprobante visible para la admin
**Reporte:** `work/out/XN1/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XN1: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-11-29-ronda9-ordenada.md` (plan e interfaces exactas); `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md` (manda sobre el diseño del 24/11 en pagos: ahora SÍ se muestran datos de transferencia de demostración y el formulario de comprobante en la suscripción del paciente); `docs/superpowers/specs/2026-11-29-inicio-vitalidad-psicologia-design.md`. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `supabase/migrations/20261129000020_comprobante_admin.sql` (NUEVA), `supabase/tests/16_comprobante_admin.sql` (NUEVA), `src/data/types.ts` (solo `AdminSubscriptionRow`), `src/data/supabase/recetas.ts` (solo `adminSubscriptionsOverview`) y su test, `src/data/mock/recetas.ts` (solo `adminSubscriptionsOverview`), `src/pages/admin/AdminSuscripcionesPage.tsx` y su test. NO toques `e2e/**`, `docs/entrega/**`, `src/pages/DeportesPage*` (son de XN2).
**Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos (XN2 no usa la base).

## Qué construir
1. **Migración 20:** `create or replace function public.admin_subscriptions_overview()` copiando la definición vigente (`supabase/migrations/20261124000012_planes_suscripcion_correo.sql`, búscala con `grep -n`) y sumando a cada objeto de `pending` y `active` las claves `payment_reference` (de `invoices.payment_reference` de la factura elegida, puede ser null) e `invoice_status` (`invoices.status` de esa misma factura). Mismos `revoke`/`grant` del final. Nada más cambia.
2. **pgTAP 16** (plan exacto): admin ve `invoice_status = 'pendiente'` y `payment_reference` null en una suscripción de paciente recién pedida; tras `report_invoice_paid` del paciente con `'TRF-123'` la admin ve `'reportada'` y `'TRF-123'`; un paciente que llama la función recibe `SOLO_ADMIN` (42501); tras `mark_invoice_paid` de la admin la fila pasa a `active` con `invoice_status = 'pagada'`.
3. **Tipos y datos:** `AdminSubscriptionRow` suma `payment_reference: string | null; invoice_status: InvoiceStatus`; el mapeo en `src/data/supabase/recetas.ts` los lee (con `?? null` / `?? 'pendiente'`); el mock los rellena (una pendiente sin comprobante y una «reportada» con comprobante).
4. **Admin → Suscripciones** (`AdminSuscripcionesPage.tsx`): en cada fila pendiente muestra la insignia «En revisión» (azul) cuando `invoice_status === 'reportada'` o «Esperando pago» (naranja) cuando `'pendiente'`, y si hay comprobante la línea «Comprobante: <número>». El botón de marcar pagada sigue igual. Tests Vitest de las dos variantes.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena une, corre la e2e completa y las revisiones RN1 ‖ RN2.`
