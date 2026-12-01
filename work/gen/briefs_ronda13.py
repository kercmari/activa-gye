# Ronda 13 (01/12/2026): arreglos de las revisiones de 11 y 12.
from pathlib import Path
OUT = Path(__file__).resolve().parents[1] / 'briefs'

COMUN = '''**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-11-30-ronda13-arreglos.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-11-30-ingredientes-y-avance-del-dia-design.md` (sección 6 manda); `docs/superpowers/specs/2026-11-29-inicio-vitalidad-psicologia-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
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
**Lee:** `docs/superpowers/specs/2026-11-30-ingredientes-y-avance-del-dia-design.md` (manda), `docs/superpowers/plans/2026-11-30-ronda13-arreglos.md`, `work/out/{{XF1,XF2,XF3}}/report.md` que existan, `work/out/gate-*.txt` y `work/out/{e2efile}` (suite e2e completa ya medida sobre este main: no la repitas). {extra_lee}Commits a revisar: los de XF1..XF3 (`git log --oneline -20`, `git log -p`).
**Alcance:** {alcance}
**NO hagas** `db reset`/`start`/`stop` ni la suite e2e completa. SQL: `docker exec supabase_db_activa-gye psql -U postgres -c "begin; ...; rollback;"` (con `set local role authenticated; set local request.jwt.claims = '{{"sub":"<uid>","role":"authenticated"}}';`). Navegador: TU preview en `$E2E_PORT` (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`), script Playwright propio en `work/out/{id_}/`, capturas a 360 y 1280; mátalo por PID. Cuentas: `docs/entrega/CUENTAS-DE-PRUEBA.md`. No cambies `app_settings` fuera de una transacción con rollback (otro revisor trabaja a la vez); lo que necesite fase 2 encendida y no puedas medir, revísalo en el código y anótalo como «revisado en código».
**Intenta romper:** busca pruebas debilitadas (aserciones quitadas, `.first()` de parche, timeouts inflados, `test.skip` nuevos).
**Veredicto:** `## Verdict: **SHIP**` o `## Verdict: **DO NOT SHIP**` (inglés, exacto). DO NOT SHIP solo por: algo de «Lo que no debe pasar» del diseño; el recuadro «¡Día N completado!» sigue sin verse con datos reales; mock de Vitest que no reproduce el estado real; la columna de consejos sigue pintándose antes de cargar la semana; regresión de las rondas 11 y 12; cambio en cuándo se abre un día; botón sin acción; pantalla sin salida; crash; gate rojo; e2e rojo por la app o prueba rota; algo de fase 2 visible con la fase apagada; scroll horizontal a 360 px; prueba debilitada. Un e2e intermitente por entorno con evidencia NO bloquea si al correrlo solo pasa. Luego `BLOCKING` (archivo:línea + cómo reproducir + arreglo sugerido, área `[hoy]` `[agenda]` `[guia]` `[hoy]` `[agenda]` `[e2e]` `[docs]`) / `non-blocking` / `no revisado`.
**Última línea:** `NEXT: el orquestador lee {id_}.`
'''





NXT='la cadena une, corre la e2e completa y las revisiones RF1 ‖ RF2.'
XF1 = impl('XF1', 'recuadro de día completado con datos reales y columna sin parpadeo en Hoy', f"""**Archivos que son tuyos (solo estos):** `src/pages/plan/HoyPage.tsx` y su test, `e2e/semana.spec.ts`. NO toques `src/pages/plan/AgendaPage*`, `src/components/guide/**` (XF2), ni `supabase/**`. **No hagas `db reset`**.
**Lee:** `work/out/RQ2/report.md` (non-blocking 1, con archivo:línea y cómo reproducir) y `supabase/migrations/20261121000006_semana_gratis.sql` (cómo se calcula `current_day`: no la cambies).

## Qué construir (sección 6 del diseño, textos EXACTOS)
1. `AvisoAvance`, rama `current_day === null`: recuadro verde de día completado según el diseño (mañana / otra fecha). Si no hay día anterior completado, deja el mensaje actual.
2. Encabezado de Hoy en ese estado: muestra el día completado (el último con `completed_at`) con ✓ «Día completado», no un día cerrado.
3. `GuiaSemanal` se monta solo cuando la carga de la semana terminó (usa el estado del hook: ni con «cargando» ni antes).
4. Vitest: el caso de día completado con `current_day: null` + `completed_at` del día 1 + día 2 con `unlocked_on` = mañana → recuadro con el texto exacto; corrige el mock viejo que simulaba `current_day: 1` completo (cámbialo, no lo borres sin reemplazo). Caso cargando → sin columna.
5. e2e `semana.spec.ts`: paciente nuevo → guarda el registro → marca la mitad → ve «¡Día 1 completado!» y «se abre mañana».
{E2E}""", NXT)

XF2 = impl('XF2', 'columna de consejos sin parpadeo en Agenda', f"""**Archivos que son tuyos (solo estos):** `src/pages/plan/AgendaPage.tsx` y su test, `src/components/guide/GuiaSemanal.tsx` y su test (solo si hace falta), `src/components/guide/guideModel.ts` y su test (solo si hace falta). NO toques `src/pages/plan/HoyPage*` ni `e2e/**` (XF1). **No hagas `db reset`**.
**Lee:** `work/out/RG1/report.md` y `work/out/RG2/report.md` (parpadeo de la columna).

## Qué construir
1. En Agenda, `GuiaSemanal` se monta solo cuando la carga de la semana terminó (con semana o sin semana); mientras carga, nada en esa columna.
2. Vitest de Agenda: con la semana cargando no hay «Consejos de esta semana»; ya cargada (mock de `listGuide` con 3 entradas) sí, con los consejos de la semana correcta. Añade el caso total = 1 en `guideModel.test.ts`.
{E2E}""", NXT)

XF3 = impl('XF3', 'arreglos de la revisión', f"""**Archivos que son tuyos:** los que nombren los BLOCKING de `work/out/RF1/report.md` y `work/out/RF2/report.md` (y en la segunda vuelta `work/out/RF3-v1/report.md`). Sin SQL.
**Lee además:** `work/out/E2E-RF.txt` (y `E2E-RF2.txt` si existe).
Arregla CADA BLOCKING con el cambio mínimo y su prueba. {E2E}
En el reporte, tabla hallazgo → arreglado (archivo:línea) / no reproducido (evidencia).""", 'la cadena corre la e2e completa y la re-revisión RF3.')

RF1 = rev('RF1', 'código y e2e', 'el recuadro de día completado sale del estado REAL de la base (comprueba en la base local cómo queda `current_day` tras completar un día con `get`/RPC de la semana como paciente, en transacción con rollback), los mocks de Vitest coinciden con ese estado, el e2e nuevo lo cubre sin debilitar nada; la columna no se monta antes de cargar en Hoy ni en Agenda. Gates y la e2e completa: para cada rojo corre ese spec solo y clasifícalo.', 'E2E-RF.txt')
RF2 = rev('RF2', 'pantallas reales', 'a 360 y 1280 con un paciente nuevo real de la base local: guarda el registro, marca la mitad → se ve ✓ «Registro de hoy guardado», ✓ «Día completado» y el recuadro verde «¡Día 1 completado! El Día 2 se abre mañana al comenzar el día (00:00, hora de Guayaquil).»; la columna «Consejos de esta semana» aparece una sola vez sin cambiar de consejos al cargar (graba o captura en dos momentos). Ingredientes y tip, Agenda sin recetas y Psicología siguen bien. Sin scroll horizontal ni errores de consola.', 'E2E-RF.txt')
RF3 = rev('RF3', 're-revisión tras los arreglos', 'cada BLOCKING de RF1 y RF2: ¿arreglado de verdad? (mide). Gates y la e2e más reciente (`E2E-RF2.txt`) en verde.', 'E2E-RF2.txt', '`work/out/{RF1,RF2,RF3-v1}/report.md` que existan, ')

for k, v in dict(XF1=XF1, XF2=XF2, XF3=XF3, RF1=RF1, RF2=RF2, RF3=RF3).items():
    (OUT / f'{k}.md').write_text(v)
print('ok')
