# XB5 — IMPLEMENTADOR (haiku) — e2e del flujo de pago completo
**Reporte:** `work/out/XB5/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).
**Commits:** empiezan con `XB5: `.
**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-01-ronda14-pagos.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md` (manda); `docs/superpowers/specs/2026-11-24-recetas-planes-suscripcion.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.

**Archivos que son tuyos (solo estos):** `e2e/pagos.spec.ts` (nuevo) y `e2e/fixtures/comprobante.png` (nuevo, PNG real pequeño < 20 KB, créalo con node sin dependencias nuevas, p. ej. desde base64). Si un e2e existente rompe por el cambio de Pagos/Suscripción, arréglalo con el cambio mínimo sin debilitarlo. **No hagas `db reset`** (la cadena ya dejó la base con la migración 25).
**Lee:** `docs/entrega/CUENTAS-DE-PRUEBA.md`, `e2e/helpers.ts` (fases y candado), `e2e/fase2.spec.ts`, `e2e/admin.spec.ts`.

## Qué construir
Con fase 2 encendida (candado de helpers; déjala como estaba): paciente nuevo (regístralo como otros specs) → Mi panel → Pagos → ve Gratis, Plan básico ($25) y Plan avanzado ($40) → elige Plan básico → elige «Nutricionista de prueba» → ve Banco Guayaquil con «Datos de demostración» → sube `comprobante.png` + número → ve «Comprobante enviado». Admin → Suscripciones → fila con «Nutricionista elegido: Nutricionista de prueba» y «Ver comprobante» (la pestaña nueva responde 200) → aprueba. Paciente → Pagos muestra el plan activo con el nutricionista; «Mi nutricionista» muestra «Nutricionista de prueba». Archivo de tipo no permitido → error visible.
Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban; los specs que cambian fases usan el candado de `e2e/helpers.ts`.

**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.
**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.

**Última línea del reporte:** `NEXT: la cadena corre la e2e completa y las revisiones RB1 ‖ RB2.`
