# Ronda 22d (05/12/2026): desde la Agenda, pedir al nutricionista para el día elegido.
import importlib.util, io, contextlib
from pathlib import Path
spec = importlib.util.spec_from_file_location('r22', Path(__file__).with_name('briefs_ronda22.py'))
r22 = importlib.util.module_from_spec(spec)
with contextlib.redirect_stdout(io.StringIO()):
    spec.loader.exec_module(r22)
OUT = r22.OUT
PLAN = 'docs/superpowers/plans/2026-12-05-ronda22d-agenda-solicitud.md'
COMUN = r22.COMUN.replace('`docs/superpowers/plans/2026-12-05-ronda22-consultas-solicitudes.md` (DISEÑO + plan con INTERFACES EXACTAS: manda; úsalas tal cual, otros agentes dependen de ellas)',
    f'`{PLAN}` (ESTA ronda: textos, props y condiciones EXACTOS; manda) y `docs/superpowers/plans/2026-12-05-ronda22-consultas-solicitudes.md` (contexto de la ronda 22)')
assert PLAN in COMUN
E2E, FIN = r22.E2E, r22.FIN
NO_RESET = r22.NO_RESET

def impl(id_, titulo, cuerpo):
    return (f'# {id_} — IMPLEMENTADOR (haiku) — {titulo}\n**Reporte:** `work/out/{id_}/report.md` (qué hiciste, archivos, gates con números, pendientes).\n'
            f'**Commits:** empiezan con `{id_}: `.\n{COMUN}\n\n{cuerpo}\n{FIN}\n**Última línea del reporte:** `NEXT: la cadena une y revisa.`\n')

def rev(id_, titulo, alcance, otro, extra=''):
    return f'''# {id_} — REVISOR (opus) — {titulo}
**Reglas:** solo revisar: nunca edites código, nunca commit, nunca push, nunca la nube. Sigue `work/TOKEN-PROTOCOL.md` (regla 3). **Máximo 15 minutos: informe escrito en los primeros 5 y reescrito tras cada paso.**
**Hallazgos:** `work/out/{id_}/report.md`
**Lee:** `{PLAN}` (manda), `work/out/{{XL1,XL2,XL3,XL4}}/report.md` que existan, `work/out/gate-*.txt`, `work/out/E2E-RL.txt` (suite e2e completa ya medida sobre este main: no la repitas). {extra}Commits a revisar: `git log --oneline 3059226..HEAD`, `git log -p 3059226..HEAD`.
**Alcance:** {alcance} Otro revisor ({otro}) trabaja a la vez.
**NO hagas** `db reset`/`start`/`stop` ni la suite e2e completa. SQL solo en transacción con rollback (`docker exec supabase_db_activa-gye psql -U postgres -c "begin; ...; rollback;"`). Navegador: TU preview en `$E2E_PORT` (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`), script Playwright propio en `work/out/{id_}/`, capturas a 360 y 1280; mátalo por PID. Cuentas: `docs/entrega/CUENTAS-DE-PRUEBA.md`, `supabase/seed.sql`; para un paciente suscrito usa los helpers de `e2e/helpers.ts` (`registrar`, `llenarFicha`, `suscribirPaciente`, `aprobarSuscripcionDe`, `fijarFases` dentro de `conCandadoDeFases`).
**Intenta romper:** pruebas debilitadas (aserciones quitadas, `.first()` de parche, timeouts inflados, `test.skip` nuevos).
**Veredicto:** `## Verdict: **SHIP**` o `## Verdict: **DO NOT SHIP**` (inglés, exacto). DO NOT SHIP solo por: algo de «Lo que no debe pasar» del plan; texto o condición distinta al plan; regresión de lo ya hecho (vitrina de Profesionales, `/solicitudes`, hilo, Agenda, semana gratis, Paywall, recetas); botón sin acción; pantalla sin salida; crash; gate rojo; e2e rojo por la app o prueba rota; scroll horizontal a 360 px; prueba debilitada. El intermitente conocido `e2e/fase1.spec.ts:49` NO bloquea si al correrlo solo pasa. Luego `BLOCKING` (archivo:línea + cómo reproducir + arreglo sugerido, área `[front]` o `[e2e]`) / `non-blocking` / `no revisado`.
**Última línea:** `NEXT: el orquestador lee {id_}.`
'''

ALL = {}
ALL['XL1'] = impl('XL1', 'Agenda: bloque «Pedir a tu nutricionista para este día»', f"""**Archivos que son tuyos (solo estos):** `src/components/plan/SolicitudDelDia.tsx` (+ `SolicitudDelDia.test.tsx`), `src/components/plan/fechasPlan.ts` (+ su test si existe), `src/pages/plan/AgendaPage.tsx` (+ su test si existe), `src/components/nutricion-solicitud/VitrinaNutricionistas.tsx`, `SolicitarNutricionista.tsx` y sus tests. NADA de `supabase/**`, `src/data/**`, `e2e/**` (XL2). {NO_RESET}
**Lee:** el plan de esta ronda ENTERO (manda); `src/pages/plan/AgendaPage.tsx`; `src/components/nutricion-solicitud/*`; `src/components/panel/ProfesionalesTab.tsx` (cómo decide con `getMyCareRequest`); `src/data/types.ts` (`CareRequest`, `sendCareMessage`).

## Qué construir
Lo del plan, con los textos EXACTOS (XL2 escribe la e2e con ellos a la vez). Vitest: con nutricionista aceptado (envía `sendCareMessage(id, 'Para el <fecha larga>: <texto>')` y navega a `/solicitudes/<id>`), con abierta dirigida (igual), sin solicitud y con abierta sin dirigir («Elegir nutricionista» muestra la vitrina y el diálogo trae «Para el …: »), mensaje corto (error exacto), error del servidor (`role="alert"`), carga y error con «Reintentar». En `AgendaPage`: el bloque aparece solo con fase 2 + suscripción activa + día sin plan + día no cerrado + día ≥ hoy (prueba cada condición que lo oculta). `VitrinaNutricionistas`/`SolicitarNutricionista` sin `mensajeInicial` siguen igual (sus tests existentes en verde, sin tocarlos salvo para agregar casos).""")
ALL['XL2'] = impl('XL2', 'e2e: pedir al nutricionista desde el día de la Agenda', f"""**Archivos que son tuyos (solo estos):** `e2e/agenda-solicitud.spec.ts` (nuevo). Si un helper de `e2e/helpers.ts` necesita un cambio mínimo y compatible, anótalo en el reporte en «Pedidos al orquestador» en lugar de hacerlo. NADA de `src/**` (XL1), `supabase/**`.
**Lee:** el plan de esta ronda ENTERO (textos EXACTOS: XL1 los implementa a la vez en otro worktree; en tu worktree todavía NO existen, así que tu spec fallará ahí: es esperado; deja la spec correcta contra el plan y comprueba que compila con `npx tsc --noEmit -p .` o `npx playwright test --list e2e/agenda-solicitud.spec.ts`); `e2e/solicitudes.spec.ts` y `e2e/helpers.ts` (cómo crear paciente suscrito, `pedirNutricionistaDePrueba`, `aceptarSolicitudDe`, fases con `fijarFases` DENTRO de `conCandadoDeFases` en cada test, porque otra spec las restaura en paralelo); `src/pages/plan/AgendaPage.tsx` (ruta `/mi-plan/agenda`, `MonthCalendar` con `aria-label` por día).

## Qué probar (cada test fija fase 2 dentro del candado)
1. Paciente suscrito SIN nutricionista: en `/mi-plan/agenda` elige un día futuro sin plan → ve «Pedir a tu nutricionista para este día» → «Elegir nutricionista» → «Solicitar» en una tarjeta → el mensaje empieza con «Para el » → completa y envía → llega a `/solicitudes/<id>` y el mensaje se ve en el hilo; en `/solicitudes` (menú) aparece la fila.
2. Paciente con nutricionista (aceptado con los helpers) → mismo día → «Mensaje para tu nutricionista» → «Enviar solicitud» → `/solicitudes/<id>` con su mensaje «Para el …»; la nutricionista entra, abre el hilo, responde; el paciente ve la respuesta en `/solicitudes/<id>`.
3. Mensaje corto → «Escribe entre 10 y 1000 caracteres.» y no navega.
4. Sin suscripción activa: el bloque no aparece (sigue el Paywall o lo que había). Día pasado: no aparece.
5. Fase 2 apagada: no aparece.
Sin `test.skip`, sin `.first()` de parche, timeouts razonables. {E2E}""")
ALL['RM8'] = rev('RM8', 'código, datos y pruebas de la ronda 22d', 'componente, condiciones de `AgendaPage`, props compatibles, mensaje enviado al hilo correcto (no a otra solicitud), quién puede escribir (`can_write` de `get_care_thread` en abierta/aceptada: verifica en SQL que `send_care_message` del paciente funciona en ambas), tests Vitest y la e2e nueva.', 'RM9')
ALL['RM9'] = rev('RM9', 'pantallas de la ronda 22d', 'a 360 y 1280: Agenda con paciente suscrito sin nutricionista (elegir, mensaje prellenado, enviar, hilo, menú «Solicitudes») y con nutricionista (enviar, la nutricionista responde, el paciente ve la respuesta); día pasado, día con plan y sin suscripción sin el bloque; vitrina de Profesionales igual que antes. Capturas en `work/out/RM9/`. Sin scroll horizontal ni errores de consola.', 'RM8')
FIX = lambda id_, area, archivos: impl(id_, f'arreglos {area} de la revisión', f"""**Archivos que son tuyos:** {archivos}. {NO_RESET}
**Lee:** `work/out/RM8/report.md`, `work/out/RM9/report.md` (y `RM10`/`RM11` si existen: mandan los más nuevos). Arregla SOLO los `BLOCKING` del área `{area}`; si no hay, escribe el reporte diciendo «sin bloqueos de {area}» y termina. Sin debilitar pruebas.""")
ALL['XL3'] = FIX('XL3', '[front]', 'los de XL1 (ver el plan)')
ALL['XL4'] = FIX('XL4', '[e2e]', '`e2e/agenda-solicitud.spec.ts` y, solo si un BLOCKING lo pide, un cambio mínimo y compatible en `e2e/helpers.ts`')
ALL['RM10'] = rev('RM10', 're-revisión: código, datos y pruebas', 'confirma que cada BLOCKING de RM8/RM9 está arreglado sin romper otra cosa (mismo alcance que RM8).', 'RM11', '`work/out/{RM8,RM9}/report.md`, ')
ALL['RM11'] = rev('RM11', 're-revisión: pantallas', 'confirma en el navegador cada BLOCKING de pantallas de RM8/RM9 (mismo alcance que RM9). Capturas en `work/out/RM11/`.', 'RM10', '`work/out/{RM8,RM9}/report.md`, ')
PLAN_E = 'docs/superpowers/plans/2026-12-05-ronda22e-aprobacion-automatica-solicitudes.md'
CE = COMUN.replace(PLAN, PLAN_E)
FIN15 = FIN.replace('máximo 20 minutos', 'máximo 15 minutos')
def implE(id_, titulo, cuerpo):
    return (f'# {id_} — IMPLEMENTADOR (haiku) — {titulo}\n**Reporte:** `work/out/{id_}/report.md` (qué hiciste, archivos, gates con números, pendientes).\n'
            f'**Commits:** empiezan con `{id_}: `.\n{CE}\n\n{cuerpo}\n{FIN15}\n**Última línea del reporte:** `NEXT: la cadena une y revisa.`\n')
SQLT = 'Prueba SQL SIN `db reset` (otra cadena usa la base): `( echo "begin; create extension if not exists pgtap with schema extensions; set local search_path = public, extensions;"; cat <migración>; sed -e "1,/^begin;/d" <pgTAP> | sed "\\$d"; echo "rollback;" ) | docker exec -i supabase_db_activa-gye psql -U postgres -v ON_ERROR_STOP=1` (ajusta el `sed` a tu archivo; lo que importa: migración + pruebas en UNA transacción con rollback). Nunca `supabase db reset`, `start`, `stop`, `test db`.'
ALL['XL5'] = implE('XL5', 'SQL: aprobación automática en request_nutritionist', f"""**Archivos que son tuyos (solo estos):** `supabase/migrations/20261205000033_aprobacion_automatica_solicitudes.sql`, `supabase/tests/29_aprobacion_automatica_solicitudes.sql`. NADA de `src/**` (XL6).
**Lee:** `{PLAN_E}` sección 1 (manda); `supabase/migrations/20261205000031_consultas_solicitudes.sql` (`request_nutritionist`, `accept_care_request`, `list_care_messages`, `care_request_messages`); `20261204000029_psicologos_citas.sql` (`auto_approve`, `auto_reply`, cómo lo usa `request_appointment`, trigger de aceptación y avisos); `supabase/tests/27_*.sql`, `28_*.sql` (patrón, y `patient_limit` alto para evitar `CUPO_LLENO`).
{SQLT}
Gates: lint/build/vitest como siempre (no tocas TS, deben seguir verdes); en lugar de `supabase test db`, tu prueba en transacción, con su salida (`ok N`) en el reporte.""")
ALL['XL6'] = implE('XL6', 'datos y pantallas: is_auto en el chat de solicitudes y texto del interruptor', f"""**Archivos que son tuyos (solo estos):** `src/data/types.ts`, `src/data/supabase/**`, `src/data/mock/**` y sus tests (solo lo de `CareMessage`/`requestNutritionist`); `src/components/solicitudes/ChatSolicitud.tsx` y su test; `src/components/citas/AprobacionAutomatica.tsx` y su test. NADA de `supabase/**` (XL5), `src/pages/plan/**`, `src/components/plan/**`, `src/components/nutricion-solicitud/**`, `e2e/**` (otra ronda). {NO_RESET}
**Lee:** `{PLAN_E}` sección 2 (manda, textos EXACTOS); `src/components/citas/ChatCita.tsx` (cómo se ve «Respuesta automática» en citas: mismo estilo); `src/data/mock/citas.ts` (cómo el mock aplica la aprobación automática de citas).""")
ALL['RM12'] = rev('RM12', 'base y datos de la ronda 22e', 'migración 33 en transacción con rollback contra el plan 22e (sección 1 y «Lo que no debe pasar»): apagado por defecto, cupo, permisos de `auto_accept_care_request`, orden de mensajes, avisos sin duplicar, citas sin cambio; mock igual a la base.', 'RM13').replace(PLAN, 'docs/superpowers/plans/2026-12-05-ronda22e-aprobacion-automatica-solicitudes.md').replace('XL1,XL2,XL3,XL4', 'XL5,XL6,XL7,XL8').replace('E2E-RL.txt', 'E2E-RL2.txt').replace('3059226..HEAD', '36db1f5..HEAD -- supabase src/data src/components/solicitudes src/components/citas').replace('área `[front]` o `[e2e]`', 'área `[sql]` o `[front]`')
ALL['RM13'] = rev('RM13', 'pantallas de la ronda 22e', 'a 360 y 1280: nutricionista activa el interruptor (texto nuevo, apagado al inicio); paciente suscrito la pide → el hilo muestra la aceptación con «Respuesta automática» y en «Solicitudes» queda aceptada; con el interruptor apagado queda esperando. Dentro de una transacción o con el candado de fases para lo que cambie configuración. Capturas en `work/out/RM13/`.', 'RM12').replace(PLAN, 'docs/superpowers/plans/2026-12-05-ronda22e-aprobacion-automatica-solicitudes.md').replace('XL1,XL2,XL3,XL4', 'XL5,XL6,XL7,XL8').replace('E2E-RL.txt', 'E2E-RL2.txt').replace('3059226..HEAD', '36db1f5..HEAD').replace('área `[front]` o `[e2e]`', 'área `[sql]` o `[front]`')
FIXE = lambda id_, area, archivos: implE(id_, f'arreglos {area} de la revisión 22e', f"""**Archivos que son tuyos:** {archivos}. {NO_RESET}
**Lee:** `work/out/RM12/report.md`, `work/out/RM13/report.md`. Arregla SOLO los `BLOCKING` del área `{area}`; si no hay, reporta «sin bloqueos de {area}» y termina. Sin debilitar pruebas. {SQLT}""")
ALL['XL7'] = FIXE('XL7', '[sql]', 'los de XL5 (migración 33 y pgTAP 29)')
ALL['XL8'] = FIXE('XL8', '[front]', 'los de XL6')
for k, v in ALL.items():
    (OUT / f'{k}.md').write_text(v)
print('ok', len(ALL))
