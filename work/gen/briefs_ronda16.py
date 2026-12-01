# Ronda 16 (01/12/2026): botón «Suscribirme» claro.
from pathlib import Path
OUT = Path(__file__).resolve().parents[1] / 'briefs'

COMUN = '''**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-01-ronda16-boton-suscribirme.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md` (manda); `docs/superpowers/specs/2026-11-24-recetas-planes-suscripcion.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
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
**Lee:** `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md` (manda), `docs/superpowers/plans/2026-12-01-ronda16-boton-suscribirme.md`, `work/out/{{XD1,XD2,XD3}}/report.md` que existan, `work/out/gate-*.txt` y `work/out/{e2efile}` (suite e2e completa ya medida sobre este main: no la repitas). {extra_lee}Commits a revisar: los de XD1..XD3 (`git log --oneline -20`, `git log -p`).
**Alcance:** {alcance}
**NO hagas** `db reset`/`start`/`stop` ni la suite e2e completa. SQL: `docker exec supabase_db_activa-gye psql -U postgres -c "begin; ...; rollback;"` (con `set local role authenticated; set local request.jwt.claims = '{{"sub":"<uid>","role":"authenticated"}}';`). Navegador: TU preview en `$E2E_PORT` (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`), script Playwright propio en `work/out/{id_}/`, capturas a 360 y 1280; mátalo por PID. Cuentas: `docs/entrega/CUENTAS-DE-PRUEBA.md`. No cambies `app_settings` fuera de una transacción con rollback (otro revisor trabaja a la vez); lo que necesite fase 2 encendida y no puedas medir, revísalo en el código y anótalo como «revisado en código».
**Intenta romper:** busca pruebas debilitadas (aserciones quitadas, `.first()` de parche, timeouts inflados, `test.skip` nuevos).
**Veredicto:** `## Verdict: **SHIP**` o `## Verdict: **DO NOT SHIP**` (inglés, exacto). DO NOT SHIP solo por: algo de «Lo que no debe pasar» del diseño; un hueco de seguridad (archivo ajeno legible o subible, nutricionista que ve comprobantes, RPC sin control de dueño o rol); dos nutricionistas aceptados para un paciente; elegir un nutricionista sin cupo; mock de Vitest que no reproduce el estado real de la base; la pestaña Pagos sin forma de suscribirse con la fase 2 encendida; regresión de las facturas de consulta o de las rondas 11–13; botón sin acción; pantalla sin salida; crash; gate rojo; e2e rojo por la app o prueba rota; algo de fase 2 visible con la fase apagada; scroll horizontal a 360 px; prueba debilitada. Un e2e intermitente por entorno con evidencia NO bloquea si al correrlo solo pasa. Luego `BLOCKING` (archivo:línea + cómo reproducir + arreglo sugerido, área `[sql]` `[datos]` `[paciente]` `[admin]` `[e2e]` `[docs]`) / `non-blocking` / `no revisado`.
**Última línea:** `NEXT: el orquestador lee {id_}.`
'''








XD1 = impl('XD1', 'tarjetas de planes con «Suscribirme» claro', f"""**Archivos que son tuyos (solo estos):** `src/components/pagos/PlanesYPago.tsx` y su test. Si otro test de `src/components/pagos/**` o `src/pages/plan/SuscribirmePage.test.tsx` busca «Elegir este plan», actualízalo al nombre nuevo sin debilitarlo. NADA de `src/pages/panel/**`, `src/pages/plan/HoyPage*`, `e2e/**` (XD2). **No hagas `db reset`**.

## Qué construir
El punto 1 del plan, EXACTO.

Vitest:
- botones con nombre «Suscribirme al Plan básico» y «Suscribirme al Plan avanzado»;
- la etiqueta «Recomendado» solo en el de mayor precio;
- el clic sigue llevando al paso 2.""", 'la cadena une, corre la e2e y las revisiones RD1 ‖ RD2.')

XD2 = impl('XD2', 'Mi panel y Hoy con botón «Suscribirme»', f"""**Archivos que son tuyos (solo estos):** `src/pages/panel/MiPanelPage.tsx` y su test, `src/pages/plan/HoyPage.tsx` y su test, `e2e/**` (solo para actualizar «Pagos» → «Suscripción y pagos» en la pestaña del panel del PACIENTE y «Elegir este plan» → «Suscribirme al …»; el menú de admin «Pagos» NO cambia). NADA de `src/components/pagos/**` (XD1). **No hagas `db reset`**.

## Qué construir
Los puntos 2 y 3 del plan, EXACTOS. Usa `usePhase(2)` y `repo.getMyPatientSubscription()`.

Vitest de MiPanelPage y de HoyPage:
- sin plan → botón «Suscribirme», que en Mi panel abre la pestaña;
- con plan activo vigente → sin botón;
- con plan pendiente → «Ver mi solicitud»;
- con la fase 2 apagada → nada;
- cargando → nada.
{E2E}""", 'la cadena une, corre la e2e y las revisiones RD1 ‖ RD2.')

XD3 = impl('XD3', 'arreglos de la revisión', f"""**Archivos que son tuyos:** los que nombren los BLOCKING de `work/out/RD1/report.md` y `work/out/RD2/report.md` (y en la segunda vuelta `work/out/RD3-v1/report.md`). Sin SQL.
**Lee además:** `work/out/E2E-RD.txt` (y `E2E-RD2.txt` si existe).
Arregla CADA BLOCKING con el cambio mínimo y su prueba. {E2E}
En el reporte, tabla hallazgo → arreglado (archivo:línea) / no reproducido (evidencia).""", 'la cadena corre la e2e completa y la re-revisión RD3.')

RD1 = rev('RD1', 'código y pruebas', 'puntos 1–3 del plan con sus textos exactos; reglas de visibilidad (sin plan, activa vigente, pendiente, fase 2 apagada, cargando o error); e2e actualizados sin debilitar; nada de admin cambió. Gates y la e2e completa.', 'E2E-RD.txt')
RD2 = rev('RD2', 'pantallas reales', 'a 360 y 1280 con un paciente real de la base local (fase 2 en transacción o revisada en código): el botón naranja «Suscribirme» se ve claro en Mi panel y en Hoy, lleva a los planes, y en las 3 tarjetas los botones quedan alineados abajo con «Recomendado» en el Plan avanzado. Sin scroll horizontal ni errores de consola. Captura cada pantalla en `work/out/RD2/`.', 'E2E-RD.txt')
RD3 = rev('RD3', 're-revisión tras los arreglos', 'cada BLOCKING de RD1 y RD2: ¿arreglado de verdad? (mide). Gates y la e2e más reciente (`E2E-RD2.txt`) en verde.', 'E2E-RD2.txt', '`work/out/{RD1,RD2,RD3-v1}/report.md` que existan, ')

for k, v in dict(XD1=XD1, XD2=XD2, XD3=XD3, RD1=RD1, RD2=RD2, RD3=RD3).items():
    (OUT / f'{k}.md').write_text(v)
print('ok')
