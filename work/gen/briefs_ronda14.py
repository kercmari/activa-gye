# Ronda 14 (01/12/2026): Pagos con planes, nutricionista elegido y comprobante.
from pathlib import Path
OUT = Path(__file__).resolve().parents[1] / 'briefs'

COMUN = '''**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-01-ronda14-pagos.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md` (manda); `docs/superpowers/specs/2026-11-24-recetas-planes-suscripcion.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Commits sin la línea `Co-Authored-By`** (regla de la dueña). No cambies el autor.'''

E2E = ('Si corres e2e: con TU preview (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`) '
       'y `E2E_PORT=$E2E_PORT npx playwright test <archivo> --reporter=line`; mata tu preview por PID (nunca `pkill -f`). Deja las fases como estaban; los specs que cambian fases usan el candado de `e2e/helpers.ts`.')
FIN = ('\n**Tiempo:** máximo 20 minutos. Commit apenas algo funcione con gates verdes; luego sigue. Lo commiteado vale.\n'
       '**Gates antes de cada commit:** `npm run -s lint` (0 errores), `npm run -s build` (exit 0), `npx vitest run` (verde); con SQL además `npx supabase test db` (verde). Reporta los números.\n')

def impl(id_, titulo, cuerpo, nxt):
    return (f'# {id_} — IMPLEMENTADOR (haiku) — {titulo}\n**Reporte:** `work/out/{id_}/report.md` (qué hiciste, archivos, gates con números, «Pedidos al orquestador», pendientes).\n'
            f'**Commits:** empiezan con `{id_}: `.\n{COMUN}\n\n{cuerpo}\n{FIN}\n**Última línea del reporte:** `NEXT: {nxt}`\n')


def rev(id_, titulo, alcance, e2efile, extra_lee=''):
    return f'''# {id_} — REVISOR (opus) — {titulo}
**Reglas:** solo revisar: nunca edites código, nunca commit, nunca push, nunca la nube. Sigue `work/TOKEN-PROTOCOL.md` (regla 3). **Máximo 15 minutos: informe escrito en los primeros 5 y reescrito tras cada paso.**
**Hallazgos:** `work/out/{id_}/report.md`
**Lee:** `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md` (manda), `docs/superpowers/plans/2026-12-01-ronda14-pagos.md`, `work/out/{{XB1,XB2,XB3,XB4,XB5,XB6,XB7}}/report.md` que existan, `work/out/gate-*.txt` y `work/out/{e2efile}` (suite e2e completa ya medida sobre este main: no la repitas). {extra_lee}Commits a revisar: los de XB1..XB7 (`git log --oneline -20`, `git log -p`).
**Alcance:** {alcance}
**NO hagas** `db reset`/`start`/`stop` ni la suite e2e completa. SQL: `docker exec supabase_db_activa-gye psql -U postgres -c "begin; ...; rollback;"` (con `set local role authenticated; set local request.jwt.claims = '{{"sub":"<uid>","role":"authenticated"}}';`). Navegador: TU preview en `$E2E_PORT` (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`), script Playwright propio en `work/out/{id_}/`, capturas a 360 y 1280; mátalo por PID. Cuentas: `docs/entrega/CUENTAS-DE-PRUEBA.md`. No cambies `app_settings` fuera de una transacción con rollback (otro revisor trabaja a la vez); lo que necesite fase 2 encendida y no puedas medir, revísalo en el código y anótalo como «revisado en código».
**Intenta romper:** busca pruebas debilitadas (aserciones quitadas, `.first()` de parche, timeouts inflados, `test.skip` nuevos).
**Veredicto:** `## Verdict: **SHIP**` o `## Verdict: **DO NOT SHIP**` (inglés, exacto). DO NOT SHIP solo por: algo de «Lo que no debe pasar» del diseño; un hueco de seguridad (archivo ajeno legible o subible, nutricionista que ve comprobantes, RPC sin control de dueño o rol); dos nutricionistas aceptados para un paciente; elegir un nutricionista sin cupo; mock de Vitest que no reproduce el estado real de la base; la pestaña Pagos sin forma de suscribirse con la fase 2 encendida; regresión de las facturas de consulta o de las rondas 11–13; botón sin acción; pantalla sin salida; crash; gate rojo; e2e rojo por la app o prueba rota; algo de fase 2 visible con la fase apagada; scroll horizontal a 360 px; prueba debilitada. Un e2e intermitente por entorno con evidencia NO bloquea si al correrlo solo pasa. Luego `BLOCKING` (archivo:línea + cómo reproducir + arreglo sugerido, área `[sql]` `[datos]` `[paciente]` `[admin]` `[e2e]` `[docs]`) / `non-blocking` / `no revisado`.
**Última línea:** `NEXT: el orquestador lee {id_}.`
'''






LEE_DATOS = 'Lee `supabase/migrations/20261124000012_planes_suscripcion_correo.sql` (choose_patient_plan, mark_invoice_paid, accept_care_request, nutri_patient_quota, my_patient_subscription), `20261129000020_comprobante_admin.sql`, `20261122000010_registro_rol_foto.sql` (bucket avatars: patrón de storage) y `src/data/supabase/plan.ts`, `account.ts`, `care.ts`.'

XB1 = impl('XB1', 'SQL: planes, nutricionista elegido, comprobante y asignación al aprobar', f"""**Archivos que son tuyos (solo estos):** `supabase/migrations/20261201000025_pagos_planes_nutricionista.sql` y `supabase/tests/21_pagos_planes_nutricionista.sql`. Si necesitas un segundo nutricionista (p. ej. uno lleno), créalo DENTRO del pgTAP (no toques `seed.sql`). NADA de `src/**` (XB2).
**Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos.
{LEE_DATOS}

## Qué construir (sección «SQL» del plan, exacta)
Todo lo de la sección SQL del plan: planes por nombre (idempotente), columnas, bucket `comprobantes` + políticas, `list_available_nutritionists`, `choose_patient_plan(p_plan, p_nutri default null)` (drop del de un argumento), `report_subscription_receipt`, `mark_invoice_paid` con asignación directa (candado por nutricionista, una sola aceptada, sin cupo → abierta como hoy), `my_patient_subscription` y `admin_subscriptions_overview` con las columnas nuevas. Copia cada función ENTERA de su ÚLTIMA versión (busca con `grep -n "function public.<nombre>" supabase/migrations/*.sql`) y cambia solo lo pedido: no pierdas comprobaciones de fase, rol, `revoke`/`grant`. Si existe la tabla `notifications`, avisa al paciente y al nutricionista al asignar siguiendo el patrón de las notificaciones existentes; si no hay patrón claro, no lo hagas y anótalo.
pgTAP 21: lo que lista el plan, más que `choose_patient_plan(plan)` con un solo argumento sigue funcionando (`nutritionist_id` null) y que `anon` no ejecuta ninguna RPC nueva.""", 'la cadena une y lanza R2 (XB3 ‖ XB4).')

XB2 = impl('XB2', 'datos TS: tipos, repo supabase y mock', f"""**Archivos que son tuyos (solo estos):** `src/data/types.ts`, `src/data/supabase/*.ts` (y sus tests), `src/data/mock/*` (y sus tests), `src/lib/comprobante.ts` + test, `src/data/supabase/errors.ts` (códigos nuevos NUTRI_NO_DISPONIBLE, COMPROBANTE_TIPO, COMPROBANTE_GRANDE, COMPROBANTE_RUTA, COMPROBANTE_NUMERO con textos claros en español). Si un componente o test existente deja de compilar por el cambio de tipos, arréglalo con el cambio mínimo (p. ej. `receipt_path: null` en datos de prueba). NADA de `supabase/**` (XB1) ni `src/components/pagos/**` (XB3). **No hagas `db reset`** (XB1 usa la base).
{LEE_DATOS}

## Qué construir (sección «TS» del plan, exacta)
Tipos y métodos del Repo tal cual el plan. Supabase: `listAvailableNutritionists` → rpc `list_available_nutritionists`; `choosePatientPlan(planId, nutritionistId)` → rpc `choose_patient_plan` con `p_plan` y `p_nutri: nutritionistId ?? null`; `uploadReceipt` valida con `validarComprobante` (lanza error con `code`) y sube con `upsert: true` a `comprobantes/<uid>/<invoiceId>.<ext>` (ext según MIME: jpg/png/webp/pdf); `reportSubscriptionReceipt` → rpc `report_subscription_receipt` (`p_invoice`, `p_reference`, `p_path`); `getReceiptUrl` → `storage.from('comprobantes').createSignedUrl(path, 600)`. Mapea las columnas nuevas de `my_patient_subscription`, `admin_subscriptions_overview` e `invoices`. Mock: 2 nutricionistas (uno con cupo, uno lleno → no listado) y flujo completo (elegir → subir → informar → aprobar asigna al elegido).
Vitest: cada método nuevo (rpc con los argumentos exactos; errores de validación sin llamar a storage).""", 'la cadena une y lanza R2 (XB3 ‖ XB4).')

XB3 = impl('XB3', 'paciente: Pagos con planes, nutricionista y comprobante', f"""**Archivos que son tuyos (solo estos):** `src/components/pagos/**` (nuevo) con tests, `src/components/panel/PagosTab.tsx` + test, `src/pages/plan/SuscribirmePage.tsx` + test. NADA de `src/pages/admin/**` (XB4), `src/data/**`, `supabase/**`, `src/components/plan/DatosTransferencia.tsx`. **No hagas `db reset`**.
**Lee:** `src/components/plan/DatosTransferencia.tsx`, `src/components/panel/MiNutricionistaTab.tsx` (estilo), `src/components/reviews/*` (reutiliza las estrellas si existen), el diseño (textos EXACTOS de los pasos y estados).

## Qué construir
Sección «UI paciente» del plan + flujo y estados del diseño. Gratis = tarjeta de la UI ($0, «Ir a mi semana» → `/mi-plan/hoy`), sin RPC. Paso 2 con «Que VITGO me asigne uno» y el texto exacto cuando no hay cupos. Paso 3: `DatosTransferencia monto` + `ComprobanteForm` (input file con etiqueta visible y `accept="image/jpeg,image/png,image/webp,application/pdf"`, número 4–100, valida con `validarComprobante` antes de subir y muestra el error; botón deshabilitado mientras envía). Fase 2 apagada: PagosTab solo lista cobros (no monta nada de planes). Las facturas de consulta siguen con su formulario de número tal cual. Cada carga con cargando / error + «Reintentar». 360 px sin scroll horizontal.
Vitest: los 4 estados de Pagos (sin plan, pendiente sin comprobante, en revisión, activa con nutricionista); plan → nutricionista → `choosePatientPlan` con el id; «Que VITGO me asigne uno» → `null`; archivo grande o de tipo malo → error sin subir; envío correcto → `uploadReceipt` y luego `reportSubscriptionReceipt` con la ruta devuelta; fase 2 apagada → sin «Elige tu plan».
{E2E}""", 'la cadena une y lanza R3 (XB5 ‖ XB6).')

XB4 = impl('XB4', 'admin: nutricionista elegido y ver comprobante', f"""**Archivos que son tuyos (solo estos):** `src/pages/admin/AdminSuscripcionesPage.tsx` + test, `src/components/admin/VerComprobanteAdmin.tsx` (nuevo) + test. NADA de `src/components/pagos/**` (XB3), `src/data/**`, `supabase/**`. **No hagas `db reset`**.

## Qué construir
Sección «Admin» del plan y «Llega a la administradora» del diseño: en cada fila de paciente, «Nutricionista elegido: <nombre>» o «VITGO asigna», el número de comprobante y el botón «Ver comprobante» cuando hay `receipt_path` (pide `repo.getReceiptUrl(path)` y abre `window.open(url, '_blank', 'noopener,noreferrer')`; si falla, mensaje visible); sin `receipt_path` → «Sin archivo». Aprobar sigue igual. 360 px sin scroll horizontal.
Vitest: con y sin archivo, con y sin nutricionista; clic → `getReceiptUrl` con la ruta exacta y `window.open`; error → mensaje.""", 'la cadena une y lanza R3 (XB5 ‖ XB6).')

XB5 = impl('XB5', 'e2e del flujo de pago completo', f"""**Archivos que son tuyos (solo estos):** `e2e/pagos.spec.ts` (nuevo) y `e2e/fixtures/comprobante.png` (nuevo, PNG real pequeño < 20 KB, créalo con node sin dependencias nuevas, p. ej. desde base64). Si un e2e existente rompe por el cambio de Pagos/Suscripción, arréglalo con el cambio mínimo sin debilitarlo. **No hagas `db reset`** (la cadena ya dejó la base con la migración 25).
**Lee:** `docs/entrega/CUENTAS-DE-PRUEBA.md`, `e2e/helpers.ts` (fases y candado), `e2e/fase2.spec.ts`, `e2e/admin.spec.ts`.

## Qué construir
Con fase 2 encendida (candado de helpers; déjala como estaba): paciente nuevo (regístralo como otros specs) → Mi panel → Pagos → ve Gratis, Plan básico ($25) y Plan avanzado ($40) → elige Plan básico → elige «Nutricionista de prueba» → ve Banco Guayaquil con «Datos de demostración» → sube `comprobante.png` + número → ve «Comprobante enviado». Admin → Suscripciones → fila con «Nutricionista elegido: Nutricionista de prueba» y «Ver comprobante» (la pestaña nueva responde 200) → aprueba. Paciente → Pagos muestra el plan activo con el nutricionista; «Mi nutricionista» muestra «Nutricionista de prueba». Archivo de tipo no permitido → error visible.
{E2E}""", 'la cadena corre la e2e completa y las revisiones RB1 ‖ RB2.')

XB6 = impl('XB6', 'textos, documentación y fase 2 apagada', f"""**Archivos que son tuyos (solo estos):** `src/components/plan/DatosTransferencia.tsx` + test, `FASES.md`, `docs/entrega/**`. NADA de `src/components/pagos/**`, `src/components/panel/**`, `src/pages/**`, `e2e/**`, `supabase/**`, `src/data/**`. **No hagas `db reset`**.

## Qué construir
1. `DatosTransferencia`, lista de pasos: paso 2 «En **Mi panel → Pagos** sube la foto o el PDF del comprobante y escribe su número.»; paso 3 «La administradora confirma el pago y se activa tu plan con tu nutricionista.». La etiqueta «Datos de demostración» se queda.
2. Vitest de `DatosTransferencia`: textos nuevos, etiqueta de demostración, monto.
3. `FASES.md`: en fase 2, Pagos con planes (Gratis, Básico, Avanzado), elección de nutricionista y comprobante con archivo.
4. `docs/entrega/` (manual de uso): sección Pagos y Suscripciones con el flujo nuevo y el «Ver comprobante» de la admin; deja claro que la cuenta es de demostración y que los datos reales se cambian en una sola constante (`CUENTA_DEMO` en `DatosTransferencia.tsx`) y los precios en Admin → Planes.""", 'la cadena corre la e2e completa y las revisiones RB1 ‖ RB2.')

XB7 = impl('XB7', 'arreglos de la revisión', f"""**Archivos que son tuyos:** los que nombren los BLOCKING de `work/out/RB1/report.md` y `work/out/RB2/report.md` (y en la segunda vuelta `work/out/RB3-v1/report.md`). SQL solo en una migración NUEVA `supabase/migrations/20261201000026_arreglos_pagos.sql` con su pgTAP `supabase/tests/22_arreglos_pagos.sql` (nunca edites la 25).
**Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos.
**Lee además:** `work/out/E2E-RB.txt` (y `E2E-RB2.txt` si existe).
Arregla CADA BLOCKING con el cambio mínimo y su prueba. {E2E}
En el reporte, tabla hallazgo → arreglado (archivo:línea) / no reproducido (evidencia).""", 'la cadena corre la e2e completa y la re-revisión RB3.')

RB1 = rev('RB1', 'base, seguridad y datos', 'migración 25 (y 26 si existe): políticas del bucket `comprobantes` (paciente A no lee ni sube en la carpeta de B; nutricionista no lee; admin sí); cada RPC nueva o cambiada con control de sesión, dueño, rol y fase, y grants (anon sin acceso); `choose_patient_plan` rechaza nutricionista lleno o que no es nutricionista; `mark_invoice_paid` deja UNA sola aceptada y respeta el cupo con dos aprobaciones seguidas al mismo nutricionista con 1 cupo libre (en transacción); sin nutricionista → abierta; planes Básico $25/5 y Avanzado $40/10; la migración es idempotente donde dice serlo. Repo y mock coinciden con lo que devuelve la base real. Gates y la e2e completa: para cada rojo corre ese spec solo y clasifícalo.', 'E2E-RB.txt')
RB2 = rev('RB2', 'pantallas reales', 'a 360 y 1280 con la base local: paciente nuevo → Mi panel → Pagos → 3 planes → nutricionista (lista con cupo y «Que VITGO me asigne uno») → Banco Guayaquil con «Datos de demostración» → subir comprobante (bueno, > 5 MB, tipo malo) → «Comprobante enviado»; admin → Suscripciones → nutricionista elegido + «Ver comprobante» abre el archivo → aprobar; paciente → plan activo + Mi nutricionista; nutricionista → ve al paciente en su tablero. Las facturas de consulta siguen pagándose por número. Sin scroll horizontal, sin errores de consola, nada de planes con la fase 2 apagada (en transacción o en código).', 'E2E-RB.txt')
RB3 = rev('RB3', 're-revisión tras los arreglos', 'cada BLOCKING de RB1 y RB2: ¿arreglado de verdad? (mide). Gates y la e2e más reciente (`E2E-RB2.txt`) en verde.', 'E2E-RB2.txt', '`work/out/{RB1,RB2,RB3-v1}/report.md` que existan, ')

for k, v in dict(XB1=XB1, XB2=XB2, XB3=XB3, XB4=XB4, XB5=XB5, XB6=XB6, XB7=XB7, RB1=RB1, RB2=RB2, RB3=RB3).items():
    (OUT / f'{k}.md').write_text(v)
print('ok')
