# Ronda 12 (30/11/2026): Guía como columna lateral en Mi plan.
from pathlib import Path
OUT = Path(__file__).resolve().parents[1] / 'briefs'

COMUN = '''**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-11-30-ronda12-guia-lateral.md` (plan e INTERFACES EXACTAS: úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-11-30-ingredientes-y-avance-del-dia-design.md` (secciones 4 y 5 mandan); `docs/superpowers/specs/2026-11-29-inicio-vitalidad-psicologia-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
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
**Lee:** `docs/superpowers/specs/2026-11-30-ingredientes-y-avance-del-dia-design.md` (manda), `docs/superpowers/plans/2026-11-30-ronda12-guia-lateral.md`, `work/out/{{XG1,XG2,XG3}}/report.md` que existan, `work/out/gate-*.txt` y `work/out/{e2efile}` (suite e2e completa ya medida sobre este main: no la repitas). {extra_lee}Commits a revisar: los de XG1..XG3 (`git log --oneline -20`, `git log -p`).
**Alcance:** {alcance}
**NO hagas** `db reset`/`start`/`stop` ni la suite e2e completa. SQL: `docker exec supabase_db_activa-gye psql -U postgres -c "begin; ...; rollback;"` (con `set local role authenticated; set local request.jwt.claims = '{{"sub":"<uid>","role":"authenticated"}}';`). Navegador: TU preview en `$E2E_PORT` (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`), script Playwright propio en `work/out/{id_}/`, capturas a 360 y 1280; mátalo por PID. Cuentas: `docs/entrega/CUENTAS-DE-PRUEBA.md`. No cambies `app_settings` fuera de una transacción con rollback (otro revisor trabaja a la vez); lo que necesite fase 2 encendida y no puedas medir, revísalo en el código y anótalo como «revisado en código».
**Intenta romper:** busca pruebas debilitadas (aserciones quitadas, `.first()` de parche, timeouts inflados, `test.skip` nuevos).
**Veredicto:** `## Verdict: **SHIP**` o `## Verdict: **DO NOT SHIP**` (inglés, exacto). DO NOT SHIP solo por: algo de «Lo que no debe pasar» del diseño; «Guía» en el menú superior; columna que tapa contenido; consejos distintos entre Hoy y Agenda el mismo día; regresión de la ronda 11 (ingredientes, aviso del día, recetas); botón sin acción; pantalla sin salida; crash; gate rojo; e2e rojo por la app o prueba rota; algo de fase 2 visible con la fase apagada; scroll horizontal a 360 px; prueba debilitada. Un e2e intermitente por entorno con evidencia NO bloquea si al correrlo solo pasa. Luego `BLOCKING` (archivo:línea + cómo reproducir + arreglo sugerido, área `[guia]` `[menu]` `[psicologia]` `[hoy]` `[agenda]` `[e2e]` `[docs]`) / `non-blocking` / `no revisado`.
**Última línea:** `NEXT: el orquestador lee {id_}.`
'''




NXT='la cadena une, corre la e2e completa y las revisiones RG1 ‖ RG2.'
XG1 = impl('XG1', 'columna «Consejos de esta semana» en Hoy y Agenda', f"""**Archivos que son tuyos (solo estos):** `src/components/guide/guideModel.ts` (solo añadir `consejosDeLaSemana`) y su test, `src/components/guide/GuiaSemanal.tsx` (NUEVO) y su test, `src/pages/plan/HoyPage.tsx`, `src/pages/plan/AgendaPage.tsx` y sus tests (solo el layout de 2 columnas y el `<GuiaSemanal />`; no cambies lo que hizo la ronda 11). NO toques `src/components/layout/**`, `e2e/**`, `docs/**` (XG2), ni `supabase/**`.

## Qué construir (sección 4 del diseño)
1. `consejosDeLaSemana` exacto del plan + tests (semana 0 → 3 primeras; semana 4 con 12 entradas → vuelve a empezar; total 2 → 2 sin repetir; ignora no publicadas).
2. `GuiaSemanal`: tarjetas compactas (ícono de categoría con `categoryIcon`, título, resumen, botón «Ver consejo» con `aria-expanded` que despliega Sí / Evita / Pasos), pie «Ver toda la guía» (`Link` a `/guia`) y rótulo «Contenido general; no reemplaza a tu nutricionista.». Cargando / error + «Reintentar» / 0 entradas → `null`. Tests de cada estado.
3. Hoy y Agenda: contenedor `lg:grid lg:grid-cols-3 lg:gap-8` con el contenido actual en `lg:col-span-2` y `<GuiaSemanal semana={{...}} />` en la tercera columna (`lg:sticky lg:top-24 self-start`); en móvil debajo. Semana = `Math.max(0, Math.floor((días entre trial.started_on y trial.today) / 7))`, 0 sin semana; usa la misma función en las dos páginas (ponla en `guideModel.ts` como `semanaDelPlan(startedOn: string | null, today: string): number` con test). Sin scroll horizontal a 360 px.
{E2E}""", NXT)

XG2 = impl('XG2', 'quitar «Guía» del menú superior', f"""**Archivos que son tuyos (solo estos):** `src/components/layout/Header.tsx` y su test, `src/pages/GuiaPage.tsx` (solo el `back` del `PageHeader`: si el usuario está en sesión vuelve a `/mi-plan/hoy`, si no a `/`) y su test, `e2e/navegacion.spec.ts` y cualquier `e2e/*.spec.ts` que haga clic en «Guía» del menú, `docs/entrega/PRUEBA-DE-BOTONES.md`, `docs/entrega/FASES.md` (solo si nombra la Guía en el menú). NO toques `src/pages/plan/**`, `src/components/guide/**` (XG1).

## Qué construir
1. Quita `{{ to: '/guia', label: 'Guía' }}` del menú de escritorio y móvil. Tests del Header: el menú queda «Inicio, Deportes, Conócenos, Contacto» (cambia la aserción, no la quites).
2. `/guia` sigue funcionando (ruta en `App.tsx` intacta); el pie de página puede mantener su enlace si lo tiene.
3. e2e: `navegacion.spec.ts` ya no espera «Guía» en el menú pero sí que `/guia` abre (200 y h1).
4. Docs: `PRUEBA-DE-BOTONES.md` — fila del menú sin Guía; nueva fila «Consejos de esta semana → Ver toda la guía».
{E2E}""", NXT)

XS1 = impl('XS1', 'Psicología: Empezar en la portada, rótulo legible, tarjetas sin íconos decorativos', f"""**Archivos que son tuyos (solo estos):** `src/pages/PsicologiaPage.tsx` y su test, `src/components/psicologia/**` (incluye `PsicologoCard` y su test), `src/data/psicologos.ts`, `e2e/inicio.spec.ts`. NO toques `src/pages/plan/**`, `src/components/guide/**` (XG1), `src/components/layout/**`, `e2e/navegacion.spec.ts`, `docs/**` (XG2), ni `src/pages/HomePage*`.

## Qué construir (sección 5 del diseño)
1. Quita la sección «Empieza hoy». Botón «Empezar» en la portada bajo el subtítulo (mismo estilo que «Comenzar» de `HomePage`), scroll suave a `#psicologos` + `focus()` (el listado con `tabIndex={{-1}}`); el listado siempre visible. Mantén `PhaseGate` y «← Volver al inicio».
2. Rótulo «Psicología» de la portada legible (blanco o naranja de marca), sin `text-brand-blue` sobre el video.
3. `PsicologoCard`: quita los íconos Camera/AtSign/Globe; añade `redes?` al tipo (exacto del plan) y pinta la fila solo si hay al menos una red, cada una como `<a>` real con `aria-label` «Instagram de <nombre>» etc. (íconos de lucide genéricos: no hay logos de marca). Los datos de demostración NO llevan redes. Tests: sin redes no hay fila ni íconos; con `redes.instagram` hay un enlace con ese href y `target="_blank"`.
4. Tests Vitest de la página (Empezar existe en la portada, no existe «Empieza hoy», 6 tarjetas visibles) y `e2e/inicio.spec.ts` actualizado al flujo nuevo: fase 3 encendida → Psicólogo → video → «Empezar» de la portada → 6 tarjetas (sin debilitar: cambia el paso, no quites aserciones).
{E2E}""", NXT)

XG3 = impl('XG3', 'arreglos de la revisión', f"""**Archivos que son tuyos:** los que nombren los BLOCKING de `work/out/RG1/report.md` y `work/out/RG2/report.md` (y en la segunda vuelta `work/out/RG3-v1/report.md`), más los «Pedidos al orquestador» de `work/out/XG1..XG2/report.md` y `work/out/XS1/report.md`. Sin SQL.
**Lee además:** `work/out/E2E-RG.txt` (y `E2E-RG2.txt` si existe).
Arregla CADA BLOCKING con el cambio mínimo y su prueba; luego non-blocking baratos (≤ 10 min). Para e2e rojos: corre el spec solo, clasifica y arregla. {E2E}
En el reporte, tabla hallazgo → arreglado (archivo:línea) / no reproducido (evidencia).""", 'la cadena corre la e2e completa y la re-revisión RG3.')

RG1 = rev('RG1', 'código y pruebas', 'consejosDeLaSemana y semanaDelPlan (bordes: total 0, 1, 2, 12; fechas en hora de Guayaquil; started_on nulo); GuiaSemanal estados; Hoy y Agenda usan la misma semana; menú sin Guía; `/guia` abre; Psicología: Empezar en portada, `redes` opcional sin enlaces inventados; no se rompió nada de la ronda 11 (ingredientes, aviso, recetas). Gates y la e2e completa: para cada rojo corre ese spec solo y clasifícalo.', 'E2E-RG.txt')
RG2 = rev('RG2', 'pantallas', 'a 360 y 1280 con un paciente con semana: Hoy y Agenda con la columna «Consejos de esta semana» a la derecha en 1280 y debajo en 360, mismos 3 consejos en las dos, «Ver consejo» despliega, «Ver toda la guía» abre /guia y su volver regresa a Mi plan; menú superior y móvil sin «Guía»; sin scroll horizontal ni errores de consola; la columna no tapa el aviso del día ni las actividades. Psicología (fase 3: enciéndela solo en una transacción con rollback o revisa en código y Vitest): «Empezar» en la portada lleva al listado, rótulo legible sobre el video, tarjetas sin íconos decorativos y sin redes inventadas.', 'E2E-RG.txt')
RG3 = rev('RG3', 're-revisión tras los arreglos', 'cada BLOCKING de RG1 y RG2: ¿arreglado de verdad? (mide, no confíes en XG3). Gates y la e2e más reciente (`E2E-RG2.txt`) en verde; para cada rojo corre ese spec solo y clasifícalo.', 'E2E-RG2.txt', '`work/out/{RG1,RG2,RG3-v1}/report.md` que existan, ')

for k, v in dict(XG1=XG1, XG2=XG2, XS1=XS1, XG3=XG3, RG1=RG1, RG2=RG2, RG3=RG3).items():
    (OUT / f'{k}.md').write_text(v)
print('ok')
