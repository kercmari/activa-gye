# Ronda 15 (01/12/2026): arreglos de Pagos.
from pathlib import Path
OUT = Path(__file__).resolve().parents[1] / 'briefs'

COMUN = '''**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-01-ronda15-arreglos-pagos.md` y `docs/superpowers/plans/2026-12-01-ronda14-pagos.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md` (manda); `docs/superpowers/specs/2026-11-24-recetas-planes-suscripcion.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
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
**Lee:** `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md` (manda), `docs/superpowers/plans/2026-12-01-ronda15-arreglos-pagos.md` y `docs/superpowers/plans/2026-12-01-ronda14-pagos.md`, `work/out/{{RB1,RB2,XC1,XC2,XC3}}/report.md` que existan, `work/out/gate-*.txt` y `work/out/{e2efile}` (suite e2e completa ya medida sobre este main: no la repitas). {extra_lee}Commits a revisar: los de XC1..XC3 (`git log --oneline -20`, `git log -p`).
**Alcance:** {alcance}
**NO hagas** `db reset`/`start`/`stop` ni la suite e2e completa. SQL: `docker exec supabase_db_activa-gye psql -U postgres -c "begin; ...; rollback;"` (con `set local role authenticated; set local request.jwt.claims = '{{"sub":"<uid>","role":"authenticated"}}';`). Navegador: TU preview en `$E2E_PORT` (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`), script Playwright propio en `work/out/{id_}/`, capturas a 360 y 1280; mátalo por PID. Cuentas: `docs/entrega/CUENTAS-DE-PRUEBA.md`. No cambies `app_settings` fuera de una transacción con rollback (otro revisor trabaja a la vez); lo que necesite fase 2 encendida y no puedas medir, revísalo en el código y anótalo como «revisado en código».
**Intenta romper:** busca pruebas debilitadas (aserciones quitadas, `.first()` de parche, timeouts inflados, `test.skip` nuevos).
**Veredicto:** `## Verdict: **SHIP**` o `## Verdict: **DO NOT SHIP**` (inglés, exacto). DO NOT SHIP solo por: algo de «Lo que no debe pasar» del diseño; un hueco de seguridad (archivo ajeno legible o subible, nutricionista que ve comprobantes, RPC sin control de dueño o rol); dos nutricionistas aceptados para un paciente; elegir un nutricionista sin cupo; mock de Vitest que no reproduce el estado real de la base; la pestaña Pagos sin forma de suscribirse con la fase 2 encendida; regresión de las facturas de consulta o de las rondas 11–13; botón sin acción; pantalla sin salida; crash; gate rojo; e2e rojo por la app o prueba rota; algo de fase 2 visible con la fase apagada; scroll horizontal a 360 px; prueba debilitada. Un e2e intermitente por entorno con evidencia NO bloquea si al correrlo solo pasa. Luego `BLOCKING` (archivo:línea + cómo reproducir + arreglo sugerido, área `[sql]` `[datos]` `[paciente]` `[admin]` `[e2e]` `[docs]`) / `non-blocking` / `no revisado`.
**Última línea:** `NEXT: el orquestador lee {id_}.`
'''







XC1 = impl('XC1', 'SQL: nombre del nutricionista real y renovar con el propio', f"""**Archivos que son tuyos (solo estos):** `supabase/migrations/20261201000026_arreglos_pagos.sql` y `supabase/tests/22_arreglos_pagos.sql`. NADA de `src/**` (XC2). Nunca edites la 25 (ya está en la nube).
**Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos.
**Lee:** `supabase/migrations/20261201000025_pagos_planes_nutricionista.sql`, `work/out/RB1/report.md` y `work/out/RB2/report.md` (non-blocking).

## Qué construir
Los puntos 1 y 2 del plan, EXACTOS. `my_patient_subscription` y `list_available_nutritionists` mantienen la MISMA forma de salida (columnas y claves): solo cambia de dónde sale el dato. `create or replace` de `mark_invoice_paid` copiada ENTERA de la 25 con el único cambio de `nutritionist_id = null` en la rama sin cupo. Conserva `revoke`/`grant`. pgTAP 22 con los casos del plan.""", 'la cadena une, corre la e2e y las revisiones RC1 ‖ RC2.')

XC2 = impl('XC2', 'mock igual a la base y Pagos con el nombre real', f"""**Archivos que son tuyos (solo estos):** `src/data/mock/**` y sus tests, `src/components/panel/PagosTab.test.tsx`. Cambia `src/components/panel/PagosTab.tsx` solo si hace falta (hoy ya muestra «por asignar» con null). NADA de `supabase/**` (XC1). **No hagas `db reset`**.
**Lee:** `work/out/RB1/report.md` (non-blocking de datos), `src/data/mock/recetas.ts`.

## Qué construir
Mock con el mismo comportamiento que la base tras el plan:
- `getMyPatientSubscription` con la suscripción activa: nombre de la `care` aceptada del paciente o null; con la pendiente: el elegido.
- Al aprobar sin cupo, `nutritionist_id` pasa a null.
- `listAvailableNutritionists` excluye la aceptada del propio paciente al contar el cupo; `nutriConCupo` usado en `choosePatientPlan` también.
- Concepto «<plan> – 1 mes».
- `FASE_NO_ACTIVA` en `choosePatientPlan`/`listAvailableNutritionists` con la fase 2 apagada.

Vitest:
- cada punto en el mock;
- en PagosTab, un plan activo con `nutritionist_name: null` muestra «Nutricionista: por asignar» y con nombre muestra el nombre.""", 'la cadena une, corre la e2e y las revisiones RC1 ‖ RC2.')

XC3 = impl('XC3', 'arreglos de la revisión', f"""**Archivos que son tuyos:** los que nombren los BLOCKING de `work/out/RC1/report.md` y `work/out/RC2/report.md` (y en la segunda vuelta `work/out/RC3-v1/report.md`). SQL solo en una migración NUEVA `supabase/migrations/20261201000027_arreglos_pagos_2.sql` con su pgTAP `supabase/tests/23_arreglos_pagos_2.sql` (nunca edites la 25 ni la 26).
**Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos.
**Lee además:** `work/out/E2E-RC.txt` (y `E2E-RC2.txt` si existe).
Arregla CADA BLOCKING con el cambio mínimo y su prueba. {E2E}
En el reporte, tabla hallazgo → arreglado (archivo:línea) / no reproducido (evidencia).""", 'la cadena corre la e2e completa y la re-revisión RC3.')

RC1 = rev('RC1', 'base', 'migración 26: puntos 1 y 2 del plan medidos en transacción con rollback (elegido lleno al aprobar → null y abierta; luego acepta otro desde la bolsa → su nombre; con cupo → elegido; nutricionista propio lleno por él → visible para él y no para otro; pendiente → elegido). Las funciones conservan TODAS las comprobaciones de la 25 (sesión, rol, fase, candado, una sola aceptada) y sus grants; forma de salida idéntica. Gates y la e2e completa.', 'E2E-RC.txt')
RC2 = rev('RC2', 'código, mock y pantallas', 'el mock reproduce la base real (compara con la base local dentro de una transacción); Vitest nuevos no débiles; Pagos con plan activo muestra el nombre real o «por asignar»; nada más cambió en Pagos ni en Admin → Suscripciones (360 y 1280, sin scroll horizontal ni errores de consola).', 'E2E-RC.txt')
RC3 = rev('RC3', 're-revisión tras los arreglos', 'cada BLOCKING de RC1 y RC2: ¿arreglado de verdad? (mide). Gates y la e2e más reciente (`E2E-RC2.txt`) en verde.', 'E2E-RC2.txt', '`work/out/{RC1,RC2,RC3-v1}/report.md` que existan, ')

for k, v in dict(XC1=XC1, XC2=XC2, XC3=XC3, RC1=RC1, RC2=RC2, RC3=RC3).items():
    (OUT / f'{k}.md').write_text(v)
print('ok')
