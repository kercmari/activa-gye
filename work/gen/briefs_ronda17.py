# Ronda 17 (01/12/2026): «Guía de hoy» dentro del registro diario.
from pathlib import Path
OUT = Path(__file__).resolve().parents[1] / 'briefs'

COMUN = '''**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-01-ronda17-guia-de-hoy.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/plans/2026-12-01-ronda17-guia-de-hoy.md` (manda); `docs/superpowers/specs/2026-11-30-ingredientes-y-avance-del-dia-design.md` (su sección 4 queda reemplazada); `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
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
**Lee:** `docs/superpowers/plans/2026-12-01-ronda17-guia-de-hoy.md`, `work/out/{{XJ1,XJ2,XJ3}}/report.md` que existan, `work/out/gate-*.txt` y `work/out/{e2efile}` (suite e2e completa ya medida sobre este main: no la repitas). {extra_lee}Commits a revisar: los de XJ1..XJ3 (`git log --oneline -20`, `git log -p`).
**Alcance:** {alcance}
**NO hagas** `db reset`/`start`/`stop` ni la suite e2e completa. SQL: `docker exec supabase_db_activa-gye psql -U postgres -c "begin; ...; rollback;"` (con `set local role authenticated; set local request.jwt.claims = '{{"sub":"<uid>","role":"authenticated"}}';`). Navegador: TU preview en `$E2E_PORT` (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`), script Playwright propio en `work/out/{id_}/`, capturas a 360 y 1280; mátalo por PID. Cuentas: `docs/entrega/CUENTAS-DE-PRUEBA.md`. No cambies `app_settings` fuera de una transacción con rollback (otro revisor trabaja a la vez); lo que necesite fase 2 encendida y no puedas medir, revísalo en el código y anótalo como «revisado en código».
**Intenta romper:** busca pruebas debilitadas (aserciones quitadas, `.first()` de parche, timeouts inflados, `test.skip` nuevos).
**Veredicto:** `## Verdict: **SHIP**` o `## Verdict: **DO NOT SHIP**` (inglés, exacto). DO NOT SHIP solo por: algo de «Lo que no debe pasar» del diseño; la pestaña «Guía» sigue en Mi plan; la columna «Consejos de esta semana» sigue en Hoy o Agenda; «Guía de hoy» no aparece junto al registro o parpadea al cargar; `/guia` pública rota o sin forma de llegar desde Mi plan; mock de Vitest que no reproduce el estado real; regresión de Pagos, «Suscribirme» o las rondas 11–16; botón sin acción; pantalla sin salida; crash; gate rojo; e2e rojo por la app o prueba rota; algo de fase 2 visible con la fase apagada; scroll horizontal a 360 px; prueba debilitada. Un e2e intermitente por entorno con evidencia NO bloquea si al correrlo solo pasa. Luego `BLOCKING` (archivo:línea + cómo reproducir + arreglo sugerido, área `[guia]` `[hoy]` `[agenda]` `[nav]` `[e2e]` `[docs]`) / `non-blocking` / `no revisado`.
**Última línea:** `NEXT: el orquestador lee {id_}.`
'''









XJ1 = impl('XJ1', '«Guía de hoy» en el registro y fuera la columna', f"""**Archivos que son tuyos (solo estos):** `src/components/guide/**` (NO `GuiaPage`), `src/pages/plan/HoyPage.tsx` y su test, `src/pages/plan/AgendaPage.tsx` y su test. NADA de `src/components/plan/BottomNav*`, `src/components/plan/PlanShell*`, `e2e/**`, docs (XJ2). **No hagas `db reset`**.

## Qué construir
Los puntos 2, 3 y 4 del plan, EXACTOS:
- Mueve `ConsejoCompacto` sin cambiar su comportamiento.
- Quita `GuiaSemanal` de Hoy y de Agenda: una sola columna.
- Borra `GuiaSemanal.tsx`, su test y las funciones del modelo que queden sin uso (`grep` antes de borrar).

Vitest:
- `diaDelPlan` y `consejoDelDia`: día 1, el día que da la vuelta, sin entradas y entradas no publicadas;
- `GuiaDelDia`: cargando, error con «Reintentar», vacío sin nada, consejo con «Guía de hoy · Día 3» y despliegue Sí / Evita / Pasos, enlace a `/guia`;
- Hoy: «Guía de hoy» dentro del registro solo cuando la semana ya cargó, y nunca «Consejos de esta semana»;
- Agenda: sin «Consejos de esta semana».""", 'la cadena une, corre la e2e y las revisiones RJ1 ‖ RJ2.')

XJ2 = impl('XJ2', 'barra de Mi plan sin Guía, e2e y docs', f"""**Archivos que son tuyos (solo estos):** `src/components/plan/BottomNav.tsx`, `src/components/plan/PlanShell.tsx` y sus tests, `e2e/**`, `FASES.md`, `docs/entrega/**`. NADA de `src/components/guide/**`, `src/pages/plan/HoyPage*`, `src/pages/plan/AgendaPage*` (XJ1). El menú de ADMIN «Guía» (`AdminShell`) NO cambia. **No hagas `db reset`**.

## Qué construir
- El punto 1 del plan, en lo que toca la barra.
- e2e: actualiza los que buscan la pestaña «Guía» de Mi plan o «Consejos de esta semana». Ahora en Hoy se ve «Guía de hoy · Día N» debajo del registro, y «Ver toda la guía» lleva a `/guia`.
  - Agrega en `e2e/semana.spec.ts` un caso: paciente en Hoy → ve «Guía de hoy» → despliega un consejo → «Ver toda la guía» abre `/guia`.
  - La barra de Mi plan tiene 3 pestañas.
- Docs: Mi plan sin la pestaña Guía; «Guía de hoy» dentro del registro diario.
{E2E}""", 'la cadena une, corre la e2e y las revisiones RJ1 ‖ RJ2.')

XJ3 = impl('XJ3', 'arreglos de la revisión', f"""**Archivos que son tuyos:** los que nombren los BLOCKING de `work/out/RJ1/report.md` y `work/out/RJ2/report.md` (y en la segunda vuelta `work/out/RJ3-v1/report.md`). Sin SQL.
**Lee además:** `work/out/E2E-RJ.txt` (y `E2E-RJ2.txt` si existe).
Arregla CADA BLOCKING con el cambio mínimo y su prueba. {E2E}
En el reporte, tabla hallazgo → arreglado (archivo:línea) / no reproducido (evidencia).""", 'la cadena corre la e2e completa y la re-revisión RJ3.')

RJ1 = rev('RJ1', 'código y pruebas', 'puntos 1–4 del plan con sus textos exactos; `ConsejoCompacto` movido sin cambiar su comportamiento; nada borrado que siga en uso (grep); rotación del consejo correcta; sin parpadeo; e2e actualizados sin debilitar; el menú de admin «Guía» intacto. Gates y la e2e completa: para cada rojo, corre ese spec solo y clasifícalo.', 'E2E-RJ.txt')
RJ2 = rev('RJ2', 'pantallas reales', 'a 360 y 1280 con un paciente real de la base local: la barra de Mi plan tiene 3 pestañas; Hoy muestra «Guía de hoy · Día N» debajo del registro, el consejo se despliega y «Ver toda la guía» abre `/guia`; Agenda va en una sola columna; `/guia` pública sigue funcionando sin sesión. Sin scroll horizontal ni errores de consola. Captura cada pantalla en `work/out/RJ2/`.', 'E2E-RJ.txt')
RJ3 = rev('RJ3', 're-revisión tras los arreglos', 'cada BLOCKING de RJ1 y RJ2: ¿arreglado de verdad? (mide). Gates y la e2e más reciente (`E2E-RJ2.txt`) en verde.', 'E2E-RJ2.txt', '`work/out/{RJ1,RJ2,RJ3-v1}/report.md` que existan, ')

for k, v in dict(XJ1=XJ1, XJ2=XJ2, XJ3=XJ3, RJ1=RJ1, RJ2=RJ2, RJ3=RJ3).items():
    (OUT / f'{k}.md').write_text(v)
print('ok')
