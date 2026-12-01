# Ronda 18 (01/12/2026): Profesionales, panel de aprobaciones y fases solo para la dueña.
from pathlib import Path
OUT = Path(__file__).resolve().parents[1] / 'briefs'

COMUN = '''**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-01-ronda18-profesionales-aprobaciones-fases.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md` (manda); `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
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
**Lee:** `docs/superpowers/plans/2026-12-01-ronda18-profesionales-aprobaciones-fases.md`, `work/out/{{XK1,XK2,XK3,XK4,XK5,XK6,XK7}}/report.md` que existan, `work/out/gate-*.txt` y `work/out/{e2efile}` (suite e2e completa ya medida sobre este main: no la repitas). {extra_lee}Commits a revisar: los de XK1..XK7 (`git log --oneline -20`, `git log -p`).
**Alcance:** {alcance}
**NO hagas** `db reset`/`start`/`stop` ni la suite e2e completa. SQL: `docker exec supabase_db_activa-gye psql -U postgres -c "begin; ...; rollback;"` (con `set local role authenticated; set local request.jwt.claims = '{{"sub":"<uid>","role":"authenticated"}}';`). Navegador: TU preview en `$E2E_PORT` (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`), script Playwright propio en `work/out/{id_}/`, capturas a 360 y 1280; mátalo por PID. Cuentas: `docs/entrega/CUENTAS-DE-PRUEBA.md`. No cambies `app_settings` fuera de una transacción con rollback (otro revisor trabaja a la vez); lo que necesite fase 2 encendida y no puedas medir, revísalo en el código y anótalo como «revisado en código».
**Intenta romper:** busca pruebas debilitadas (aserciones quitadas, `.first()` de parche, timeouts inflados, `test.skip` nuevos).
**Veredicto:** `## Verdict: **SHIP**` o `## Verdict: **DO NOT SHIP**` (inglés, exacto). DO NOT SHIP solo por: algo de «Lo que no debe pasar» del diseño; algo de «Lo que no debe pasar» del diseño; un admin sin `manages_phases` que ve o cambia fases (también llamando la RPC); un usuario que se da `manages_phases`; cambiar de nutricionista sin suscripción o a uno lleno; dos aceptados; mock de Vitest que no reproduce la base real; regresión de Pagos, «Suscribirme», «Guía de hoy» o las rondas 11–17; botón sin acción; pantalla sin salida; crash; gate rojo; e2e rojo por la app o prueba rota; algo de fase 2 visible con la fase apagada; scroll horizontal a 360 px; prueba debilitada. Un e2e intermitente por entorno con evidencia NO bloquea si al correrlo solo pasa. Luego `BLOCKING` (archivo:línea + cómo reproducir + arreglo sugerido, área `[sql]` `[datos]` `[paciente]` `[admin]` `[e2e]` `[docs]`) / `non-blocking` / `no revisado`.
**Última línea:** `NEXT: el orquestador lee {id_}.`
'''










XK1 = impl('XK1', 'SQL: manages_phases, cambiar de nutricionista y pendientes de nutricionista', f"""**Archivos que son tuyos (solo estos):** `supabase/migrations/20261201000028_profesionales_aprobaciones_fases.sql`, `supabase/tests/24_profesionales_aprobaciones_fases.sql`, `supabase/seed.sql` (solo el admin de prueba y la nueva admin2). Si un pgTAP anterior rompe porque cambia fases con un admin que ahora necesita `manages_phases`, arréglalo con el cambio mínimo (el admin del seed ya lo tiene). NADA de `src/**` (XK2).
**Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos.
**Lee:** `supabase/migrations/20261122000010_registro_rol_foto.sql` (trigger guardia y `admin_review_nutri`), `20261201000025_pagos_planes_nutricionista.sql`, `20261201000026_arreglos_pagos.sql` y `20261201000027_arreglos_pagos_2.sql` (cupo, candado y `notify`), `supabase/seed.sql`.

## Qué construir
La sección «SQL (XK1)» del plan, EXACTA. Copia cada función ENTERA de su ÚLTIMA versión y cambia solo lo pedido.""", 'la cadena une y lanza R2 (XK3 ‖ XK4).')

XK2 = impl('XK2', 'datos TS: permiso de fases, cambiar de nutricionista y pendientes', f"""**Archivos que son tuyos (solo estos):** `src/data/**` (tipos, supabase, mock, errores) y sus tests, `src/auth/**` SOLO si la sesión necesita mapear `manages_phases`. Si algo existente deja de compilar por los tipos, haz el cambio mínimo. NADA de `supabase/**` (XK1), `src/pages/**`, `src/components/**`. **No hagas `db reset`** (XK1 usa la base).
**Lee:** el plan (sección «TS (XK2)») y `src/data/supabase/account.ts`, `care.ts`, `plan.ts`.

## Qué construir
La sección «TS (XK2)» del plan, EXACTA. Si XK1 crea `admin_pending_nutritionists`, mapéala; si ya hay una forma de listar las solicitudes de nutricionista (busca `nutri_status` y `requested_role` en `src/data`), reutilízala y anótalo.

Vitest de cada método nuevo, con los argumentos exactos de la rpc y los errores.""", 'la cadena une y lanza R2 (XK3 ‖ XK4).')

XK3 = impl('XK3', 'paciente: pestaña Profesionales', f"""**Archivos que son tuyos (solo estos):** los de la sección «UI paciente (XK3)» del plan con sus tests, y `src/components/pagos/ElegirNutricionista.tsx` SOLO para agregar las props opcionales. NADA de `src/pages/admin/**`, `src/components/admin/**`, `src/App.tsx` (XK4), `src/data/**`, `supabase/**`. **No hagas `db reset`**.

## Qué construir
La sección 1 del diseño, con sus textos EXACTOS, y las tarjetas de psicólogos tal como se ven en `/psicologia`.

Vitest:
- con la suscripción activa: «Cambiar de nutricionista» → lista sin el actual ni VITGO → confirmar → `changeMyNutritionist(id)`;
- sin nutricionista asignado: «Elegir mi nutricionista»;
- sin suscripción: las franjas «Suscríbete para…» con «Suscribirme»;
- con la fase 3 apagada: sin psicólogos;
- con la fase 3 encendida y suscripción: «Elige tu psicólogo» con las tarjetas;
- `?tab=nutricionista` abre «Profesionales»;
- errores visibles.
{E2E}""", 'la cadena une y lanza R3 (XK5 ‖ XK6).')

XK4 = impl('XK4', 'admin: Aprobaciones y Fases solo para la dueña', f"""**Archivos que son tuyos (solo estos):** los de la sección «UI admin (XK4)» del plan con sus tests. NADA de `src/pages/panel/**`, `src/components/panel/**`, `src/components/pagos/**` (XK3), `src/data/**`, `supabase/**`. **No hagas `db reset`**.

## Qué construir
Las secciones 2 y 3 (UI) del diseño, con sus textos EXACTOS. Extrae la fila pendiente sin cambiar lo que ve ni lo que hace en Suscripciones: sus tests actuales deben seguir pasando sin debilitarlos.

Vitest:
- Aprobaciones: las dos secciones, aprobar y anular la suscripción, aprobar y rechazar al nutricionista, vacío, error;
- el contador suma las dos cosas;
- con `manages_phases` true se ve «Fases» en el menú y en Resumen; con false no, y `/admin/fases` muestra «No tienes acceso».""", 'la cadena une y lanza R3 (XK5 ‖ XK6).')

XK5 = impl('XK5', 'e2e: profesionales, aprobaciones y fases', f"""**Archivos que son tuyos (solo estos):** `e2e/profesionales.spec.ts` y `e2e/aprobaciones.spec.ts` (nuevos), y los e2e existentes que nombren la pestaña «Mi nutricionista» o que entren a Fases con otra cuenta (cambio mínimo, sin debilitar). **No hagas `db reset`** (la cadena ya aplicó la migración 28).
**Lee:** `docs/entrega/CUENTAS-DE-PRUEBA.md`, `e2e/helpers.ts`, `e2e/pagos.spec.ts`, `e2e/fase2.spec.ts`.

## Qué construir
- `aprobaciones.spec.ts`:
  1. Un paciente nuevo se suscribe (con el helper de `pagos.spec.ts` o el mismo flujo).
  2. `admin2@activagye.test` entra a Admin → Aprobaciones, ve la solicitud y la aprueba.
  3. admin2 NO ve «Fases» en el menú, y `/admin/fases` le muestra «No tienes acceso».
  4. `admin@activagye.test` sí ve «Fases».
- `profesionales.spec.ts`:
  1. Un paciente con suscripción activa entra a Mi panel → Profesionales.
  2. Ve su nutricionista y «Cambiar de nutricionista». Si hay un segundo nutricionista con cupo en el seed, cambia y ve el nuevo nombre; si no, comprueba «Por ahora no hay nutricionistas con cupo».
  3. Con la fase 3 encendida (candado de helpers; déjala como estaba) ve «Elige tu psicólogo» con tarjetas.
  4. Un paciente sin suscripción ve «Suscríbete para elegir tu nutricionista».
{E2E}""", 'la cadena corre la e2e completa y las revisiones RK1 ‖ RK2.')

XK6 = impl('XK6', 'documentación', f"""**Archivos que son tuyos (solo estos):** `FASES.md`, `docs/entrega/**`. NADA más. **No hagas `db reset`**.

## Qué construir
- La pestaña «Profesionales»: cambiar de nutricionista y elegir psicólogo (por WhatsApp, perfiles de demostración) con la suscripción activa.
- El panel «Aprobaciones»: suscripciones y nutricionistas.
- «Fases» solo para la cuenta con permiso de fases. Explica que se da desde la base, que no hay botón y por qué.
- En `CUENTAS-DE-PRUEBA.md`, agrega `admin2@activagye.test`: admin sin Fases, con la misma contraseña de prueba que el admin. Léela del seed; no inventes.
- NUNCA pongas correos reales.""", 'la cadena corre la e2e completa y las revisiones RK1 ‖ RK2.')

XK7 = impl('XK7', 'arreglos de la revisión', f"""**Archivos que son tuyos:** los que nombren los BLOCKING de `work/out/RK1/report.md` y `work/out/RK2/report.md` (y en la segunda vuelta `work/out/RK3-v1/report.md`). SQL solo en una migración NUEVA `supabase/migrations/20261201000029_arreglos_profesionales.sql` con su pgTAP `supabase/tests/25_arreglos_profesionales.sql` (nunca edites la 28).
**Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos.
**Lee además:** `work/out/E2E-RK.txt` (y `E2E-RK2.txt` si existe).
Arregla CADA BLOCKING con el cambio mínimo y su prueba. {E2E}
En el reporte, tabla hallazgo → arreglado (archivo:línea) / no reproducido (evidencia).""", 'la cadena corre la e2e completa y la re-revisión RK3.')

RK1 = rev('RK1', 'base y seguridad', 'migración 28 (y 29 si existe):\n- `manages_phases`: nadie se lo pone (`update` directo, RPC de perfil, `adminSetRole`); admin2 recibe `SOLO_DUENA` llamando `admin_set_settings` directo;\n- `change_my_nutritionist`: todas las ramas, el candado, una sola aceptada, la anterior finalizada y los avisos;\n- la RPC de nutricionistas pendientes, solo para admin;\n- los grants (anon sin acceso);\n- el seed: admin2 entra y es admin;\n- repo y mock iguales a la base.\nGates y la e2e completa.', 'E2E-RK.txt')
RK2 = rev('RK2', 'pantallas reales', 'a 360 y 1280 con la base local:\n- paciente con suscripción activa → Profesionales (cambiar de nutricionista; psicólogos con la fase 3 dentro de una transacción o revisado en código);\n- paciente sin suscripción → franjas «Suscríbete…»;\n- admin2 → menú sin «Fases», Aprobaciones con las dos secciones, aprobar;\n- admin → «Fases» visible;\n- Suscripciones se ve igual que antes.\nSin scroll horizontal ni errores de consola. Capturas en `work/out/RK2/`.', 'E2E-RK.txt')
RK3 = rev('RK3', 're-revisión tras los arreglos', 'cada BLOCKING de RK1 y RK2: ¿arreglado de verdad? (mide). Gates y la e2e más reciente (`E2E-RK2.txt`) en verde.', 'E2E-RK2.txt', '`work/out/{RK1,RK2,RK3-v1}/report.md` que existan, ')

for k, v in dict(XK1=XK1, XK2=XK2, XK3=XK3, XK4=XK4, XK5=XK5, XK6=XK6, XK7=XK7, RK1=RK1, RK2=RK2, RK3=RK3).items():
    (OUT / f'{k}.md').write_text(v)
print('ok')
