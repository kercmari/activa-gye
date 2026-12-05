# Ronda 22 (05/12/2026): planes por consultas y solicitud de nutricionista con chat.
from pathlib import Path
OUT = Path(__file__).resolve().parents[1] / 'briefs'

COMUN = '''**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-05-ronda22-consultas-solicitudes.md` (DISEÑO + plan con INTERFACES EXACTAS: manda; úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md`; `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
**Convenciones:** datos SOLO con `import { repo } from '<ruta>/data'`; fases con `usePhase(n)` y `PhaseGate`; UI de `src/components/ui/`; estilo de las páginas existentes; bien a 360 y 1280 px; cada carga con cargando / vacío / error + «Reintentar»; ningún botón sin acción ni pantalla sin salida; textos en español de Ecuador.
**Reglas SQL:** nunca edites migraciones anteriores; SQL nuevo solo en tu migración nueva con su pgTAP (`begin; select plan(n); … select * from finish(); rollback;`, patrón de `supabase/tests/0*.sql`). NUNCA `supabase start/stop`, `db push`, `link`.
**Otros agentes trabajan a la vez en otros worktrees:** toca SOLO tus archivos. Nunca push, deploy ni nube (`supabase link`, `db push`, `db query --remote`, `wrangler`). No leas ni imprimas `.env*`. No instales dependencias.
**Animaciones (rondas 19–20):** si animas algo, importa GSAP SOLO desde `src/lib/motion.ts`, respeta reducir movimiento y no cambies portadas ni escenas existentes.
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
**Lee:** `docs/superpowers/plans/2026-12-05-ronda22-consultas-solicitudes.md`, `work/out/{{XM1,XM2,XM3,XM4,XM5,XM6,XM7,XM8,XM9,XM10,XM11}}/report.md` que existan, `work/out/gate-*.txt` y `work/out/{e2efile}` (suite e2e completa ya medida sobre este main: no la repitas). {extra_lee}Commits a revisar: los de XM1..XM11 (`git log --oneline -20`, `git log -p`).
**Alcance:** {alcance}
**NO hagas** `db reset`/`start`/`stop` ni la suite e2e completa. SQL: `docker exec supabase_db_activa-gye psql -U postgres -c "begin; ...; rollback;"` (con `set local role authenticated; set local request.jwt.claims = '{{"sub":"<uid>","role":"authenticated"}}';`). Navegador: TU preview en `$E2E_PORT` (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`), script Playwright propio en `work/out/{id_}/`, capturas a 360 y 1280; mátalo por PID. Cuentas: `docs/entrega/CUENTAS-DE-PRUEBA.md` y `supabase/seed.sql` (`usuario@`, `nutri@`, `psicologo@`, `admin@activagye.test`). No cambies `app_settings` fuera de una transacción con rollback (otro revisor trabaja a la vez); lo que necesite fase 2 encendida y no puedas medir, revísalo en el código y anótalo como «revisado en código».
**Intenta romper:** busca pruebas debilitadas (aserciones quitadas, `.first()` de parche, timeouts inflados, `test.skip` nuevos).
**Veredicto:** `## Verdict: **SHIP**` o `## Verdict: **DO NOT SHIP**` (inglés, exacto). DO NOT SHIP solo por: algo de «Lo que no debe pasar» del plan; mock de Vitest que no reproduce la base real; regresión de lo ya desplegado (registro, Pagos y comprobante sin número, Profesionales, Aprobaciones, citas y chat de la ronda 21, aprobación automática, «Guía de hoy», portadas, animaciones); algo de nutricionistas con la fase 2 apagada o de psicólogos con la fase 3 apagada; botón sin acción; pantalla sin salida; crash; gate rojo; e2e rojo por la app o prueba rota; scroll horizontal a 360 px; prueba debilitada. El e2e intermitente conocido `e2e/fase1.spec.ts:49` (cupos) NO bloquea si al correrlo solo pasa. Luego `BLOCKING` (archivo:línea + cómo reproducir + arreglo sugerido, área `[sql]` `[datos]` `[planes]` `[paciente]` `[chat]` `[nutri-admin]` `[e2e]` `[docs]` `[docs]`) / `non-blocking` / `no revisado`.
**Última línea:** `NEXT: el orquestador lee {id_}.`
'''

NO_RESET = '**No hagas `db reset`** ni `supabase test db` (otros usan la base).'
PROPIOS_NADA = 'NADA de `supabase/**`, `src/data/**`, `src/auth/**` (R1) ni de los archivos de los otros agentes de tu fase (lista en el plan, tabla «Fases»).'
RUTAS = '**Rutas ya en main:** `/solicitudes` → `src/pages/solicitudes/SolicitudesPage.tsx`, `/solicitudes/:id` → `src/pages/solicitudes/SolicitudPage.tsx`, `/admin/solicitudes` → `src/pages/admin/AdminSolicitudesPage.tsx` (esqueletos `return null`). Reemplaza SOLO los que te tocan; no toques `src/App.tsx`.'

XM1 = impl('XM1', 'SQL: consultas en los planes y solicitud de nutricionista con hilo', f"""**Archivos que son tuyos (solo estos):** `supabase/migrations/20261205000031_consultas_solicitudes.sql`, `supabase/tests/27_consultas_solicitudes.sql`, y los pgTAP EXISTENTES que esperen el comportamiento viejo (recetas descontadas al entregar, accept de la bolsa) — cambio mínimo, sin debilitar. NADA de `src/**` (XM2).
**Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos.
**Lee:** el plan, secciones **1, 2 y «Lo que no debe pasar» (mandan)**; `supabase/migrations/20261204000029_psicologos_citas.sql` (citas, `notify` sin duplicar, patrón del hilo y de los errores); la ÚLTIMA versión de cada función que redefines (`grep -n "function public.<nombre>" supabase/migrations/*.sql`, la de mayor número manda): la que suma `recipes_left` al aprobar, `deliver_prescription`, `request_appointment`, `respond_appointment`, `cancel_appointment`, `accept_care_request`, `list_open_care_requests`; `20261121000002_fases_ficha_solicitudes.sql` (`care_requests`, índice único de activa).

## Qué construir
Las secciones 1 y 2 del plan, EXACTAS (nombres, firmas, errores, avisos, RLS, grants; `anon` sin nada nuevo). Al redefinir una función, cópiala ENTERA de su última versión y cambia solo lo que pide el plan. pgTAP con: consultas al aprobar, `SIN_CONSULTAS` (también con aprobación automática), devolución al rechazar y al cancelar, recetas sin límite, vitrina, `request_nutritionist` (cada error, actualizar la abierta, insertar), solicitud dirigida fuera de la bolsa ajena, aceptar solo el dirigido, hilo (participantes, admin sí, tercero y otro nutricionista no, chat cerrado), `list_my_threads`, `admin_list_care_requests`, avisos sin duplicar, fase 2 apagada, `anon`.
En el reporte, para XM2: firmas exactas y forma JSON de cada RPC.""", 'la cadena une y lanza R2 (XM3 ‖ XM4 ‖ XM5 ‖ XM6).')

XM2 = impl('XM2', 'datos TS: consultas, vitrina de nutricionistas, hilo y bandeja', f"""**Archivos que son tuyos (solo estos):** `src/data/**` (tipos, supabase, mock, errores) y sus tests. Si algo existente deja de compilar por los tipos, cambio mínimo. NADA de `supabase/**` (XM1), `src/pages/**`, `src/components/**`. {NO_RESET}
**Lee:** el plan, secciones 1, 2 y **4 (manda)**; `src/data/supabase/appointments.ts` y `src/data/mock/citas.ts` (patrón de la ronda 21); `src/data/supabase/plan.ts`, `care.ts`; `src/data/mock/recetas.ts`.

## Qué construir
La sección 4 EXACTA, con los nombres de argumentos de la sección 2 (`p_nutritionist`, `p_message`, `p_id`, `p_body`, `p_accept`). `SubscriptionPlan.consult_quota`. El mock aplica las MISMAS reglas: consultas al aprobar; `requestAppointment` exige y descuenta consultas (`SIN_CONSULTAS`), devuelve al rechazar o cancelar; recetas sin límite; `requestNutritionist` con todos sus errores y la actualización de la abierta; hilo con participantes (admin incluido); `listMyThreads` con solicitudes y citas; `adminListCareRequests`. Textos de error en español en `errors.ts` para `SIN_CONSULTAS`, `SOLICITUD_MENSAJE`, `NUTRI_YA_ASIGNADO`, `NUTRI_SIN_CUPO` (texto de `SIN_CONSULTAS`: «Ya usaste las consultas de tu plan este mes.»).
Vitest de cada método (argumentos exactos de la rpc, mapeo, errores) y del mock.""", 'la cadena une y lanza R2 (XM3 ‖ XM4 ‖ XM5 ‖ XM6).')

XM3 = impl('XM3', 'planes por consultas: flujo de 2 pasos, beneficios, plan activo, Admin → Planes y AgendarCita', f"""**Archivos que son tuyos (solo estos):** `src/components/pagos/**` (`PlanesYPago.tsx`, `ComprobanteForm.tsx` si hace falta) y sus tests; `src/components/panel/PagosTab.tsx` y su test; `src/pages/plan/SuscribirmePage.tsx` y su test; `src/pages/admin/AdminPlanesPage.tsx` y su test; `src/components/psicologia/AgendarCita.tsx` y su test. {PROPIOS_NADA} {NO_RESET}
**Lee:** el plan, secciones **1 y 3 («Planes», «Plan activo», «Admin → Planes», «AgendarCita»; textos EXACTOS)** y 4.

## Qué construir
- `PlanesYPago`: 2 pasos (sin «Elige tu nutricionista»; `choosePatientPlan(plan, null)`), beneficios de cada plan (`features`) con ícono check; semana gratis igual.
- Plan activo en `PagosTab` y `SuscribirmePage`: «Te quedan X de Y consultas · vence el …» con `repo.getMyConsultBalance()` y la barra de la ronda 19 (`BarraProgreso`); «Incluye:» + beneficios; nada de recetas.
- Admin → Planes: «Consultas al mes» (0..60) en lugar de «Recetas al mes».
- `AgendarCita`: «Te quedan N consultas este mes»; con 0, el texto, botón deshabilitado y «Ver planes»; `SIN_CONSULTAS` muestra ese texto.
- Vitest de todo lo anterior (con y sin saldo, 0 consultas, error). {E2E}""", 'la cadena une y lanza R3 (XM7 ‖ XM8 ‖ XM9).')

XM4 = impl('XM4', 'paciente: «Tu nutricionista» con vitrina y SolicitarNutricionista', f"""**Archivos que son tuyos (solo estos):** `src/components/panel/ProfesionalesTab.tsx` y su test; nuevos `src/components/nutricion-solicitud/**` (p. ej. `VitrinaNutricionistas.tsx`, `NutricionistaCard.tsx`, `SolicitarNutricionista.tsx`) y sus tests. {PROPIOS_NADA} {NO_RESET}
**Lee:** el plan, sección **3 («Mi panel → Profesionales → Tu nutricionista»; textos EXACTOS)** y 4; `src/components/psicologia/PsicologoCard.tsx` y `AgendarCita.tsx` (estilo de tarjeta y diálogo de la ronda 21, NO los edites); `src/components/profile/ConfirmDialog.tsx`.

## Qué construir
La sección «Tu nutricionista» con sus 5 estados (asignado, sin asignar con suscripción → vitrina, solicitud abierta, sin suscripción, sin nutricionistas aprobados); `SolicitarNutricionista` (mensaje 10..1000, ayuda, foco/Escape, errores) que al enviar navega a `/solicitudes/<id>`; «Sin cupo por ahora». Con la fase 2 apagada nada de esto. Lo de psicólogos y «Mis citas» de la ronda 21 se queda igual.
Vitest: cada estado, el diálogo (validación, envío y navegación, cada error), sin cupo, fase 2 apagada. {E2E}""", 'la cadena une y lanza R3 (XM7 ‖ XM8 ‖ XM9).')

XM5 = impl('XM5', 'bandeja /solicitudes, chat /solicitudes/:id y menú «Solicitudes»', f"""**Archivos que son tuyos (solo estos):** `src/pages/solicitudes/SolicitudesPage.tsx` y `src/pages/solicitudes/SolicitudPage.tsx` (reemplaza los esqueletos) y sus tests; nuevos `src/components/solicitudes/**` y sus tests; `src/components/layout/Header.tsx` (SOLO el enlace «Solicitudes» del paciente con su número) y su test. {PROPIOS_NADA} No edites `src/components/citas/**` (ronda 21): puedes importarlos si sus props sirven; si no, haz los tuyos en `src/components/solicitudes/`. {NO_RESET}
{RUTAS}
**Lee:** el plan, sección **3 («Menú de arriba», «/solicitudes», «/solicitudes/:id»; textos EXACTOS)** y 4; `src/pages/citas/CitaPage.tsx` y `src/components/citas/*` (chat de la ronda 21: mismo aspecto).

## Qué construir
- `/solicitudes`: bandeja con `listMyThreads` (tipo, estado, último mensaje, fecha, enlace), vacío con «Ver profesionales», cargando/error con «Reintentar».
- `/solicitudes/:id`: hilo con `getCareThread` + `listCareMessages` (burbujas, nombre y rol del otro, admin = «Administración VITGO», etiqueta de evento), envío 1..1000, «Aceptar»/«Rechazar» con mensaje para el nutricionista dirigido (`can_respond`), «Esta conversación está cerrada», «No tienes acceso» con salida, actualizar al abrir, en `visibilitychange` (limpia el listener) y con «Actualizar»; bien a 360 px. Sirve a paciente, nutricionista y admin.
- Menú «Solicitudes» del paciente con la fase 2 y número de avisos `solicitud`/`cita` sin leer (usa lo que ya exista para avisos).
- Vitest de todo lo anterior. {E2E}""", 'la cadena une y lanza R3 (XM7 ‖ XM8 ‖ XM9).')

XM6 = impl('XM6', 'nutricionista y administración: solicitudes dirigidas', f"""**Archivos que son tuyos (solo estos):** `src/pages/nutri/SolicitudesPage.tsx` y su test; `src/pages/admin/AdminSolicitudesPage.tsx` (reemplaza el esqueleto) y su test; `src/components/admin/AdminShell.tsx` (SOLO el enlace «Solicitudes de nutricionista» con su contador) y su test; `src/pages/admin/AdminHomePage.tsx` (SOLO la tarjeta o enlace) y su test. {PROPIOS_NADA} {NO_RESET}
{RUTAS}
**Lee:** el plan, sección **3 («Nutricionista → /nutri/solicitudes», «Admin → /admin/solicitudes»; textos EXACTOS)** y 4; `src/pages/admin/AdminAprobacionesPage.tsx` (estilo de lista admin).

## Qué construir
- `/nutri/solicitudes`: arriba «Solicitudes para ti» (las dirigidas, con el mensaje del paciente y «Abrir chat» → `/solicitudes/<id>`), debajo la bolsa como hoy.
- `/admin/solicitudes`: «Solicitudes de nutricionista» con `adminListCareRequests` (paciente, nutricionista, estado, último mensaje, fecha, «Abrir chat»), vacío y error con «Reintentar»; enlace y contador de abiertas en el menú de admin y en el inicio de admin. Con la fase 2 apagada, la sección no aparece.
- Vitest de todo lo anterior. {E2E}""", 'la cadena une y lanza R3 (XM7 ‖ XM8 ‖ XM9).')

XM7 = impl('XM7', 'e2e: planes por consultas', f"""**Archivos que son tuyos (solo estos):** nuevo `e2e/consultas.spec.ts`; y los e2e EXISTENTES que esperen el paso «Elige tu nutricionista» al elegir plan, «recetas» en el plan activo o «Recetas al mes» (cambio mínimo al flujo nuevo, sin debilitar). NADA de `e2e/solicitudes.spec.ts` (XM8). {NO_RESET} (la cadena ya aplicó la migración 31).
**Lee:** la sección «e2e» del plan (XM7, manda); `supabase/seed.sql`, `docs/entrega/CUENTAS-DE-PRUEBA.md`; `e2e/helpers.ts`; `e2e/pagos.spec.ts`, `e2e/citas-chat.spec.ts`.

## Qué construir
Los pasos 1–4 de XM7. Pacientes registrados en TU spec con correos únicos (XM8 corre a la vez). Candado de fases (`conCandadoDeFases`) solo alrededor de lo que cambia o depende de fases; déjalas como estaban. Nada de `waitForTimeout` largos. {E2E}""", 'la cadena corre la e2e completa y las revisiones RM1 ‖ RM2 ‖ RM4.')

XM8 = impl('XM8', 'e2e: solicitud de nutricionista y chat', f"""**Archivos que son tuyos (solo estos):** nuevo `e2e/solicitudes.spec.ts`. NADA más. {NO_RESET} (la cadena ya aplicó la migración 31).
**Lee:** la sección «e2e» del plan (XM8, manda); `supabase/seed.sql`, `docs/entrega/CUENTAS-DE-PRUEBA.md`; `e2e/helpers.ts`; `e2e/aprobaciones.spec.ts` y `e2e/citas-registro.spec.ts` (paciente suscrito, nutricionista, admin).

## Qué construir
Los pasos 1–8 de XM8. Pacientes registrados en TU spec con correos únicos (XM7 corre a la vez); si el nutricionista de prueba se llena de cupo, finaliza la atención al final como hacen los specs existentes. Candado de fases solo alrededor de lo que cambia o depende de fases. Nada de `waitForTimeout` largos. {E2E}""", 'la cadena corre la e2e completa y las revisiones RM1 ‖ RM2 ‖ RM4.')

XM9 = impl('XM9', 'documentación', f"""**Archivos que son tuyos (solo estos):** `FASES.md`, `docs/entrega/**`. NADA más. {NO_RESET}

## Qué construir
- Planes por consultas (Básico 2, Avanzado 4, editable en Admin → Planes): qué es una consulta (una cita), cuándo se descuenta y cuándo vuelve; recetas sin límite; flujo de suscripción en 2 pasos.
- Pedir nutricionista con mensaje después de suscribirse; el nutricionista acepta o rechaza con mensaje; la administración puede leer y responder esas solicitudes (no las citas); menú «Solicitudes» del paciente; no es tiempo real.
- Manual corto para la administración: `/admin/solicitudes`.
- NUNCA correos reales.""", 'la cadena une y lanza R3 (XM7 ‖ XM8 ‖ XM9).')

def arreglo(id_, areas, archivos, rev_v1):
    return impl(id_, f'arreglos de la revisión ({areas})', f"""**Solo los BLOCKING de las áreas {areas}** de `work/out/RM1/report.md`, `work/out/RM2/report.md` y `work/out/RM4/report.md` (en la segunda vuelta: `{rev_v1}`). Otro agente arregla las demás áreas a la vez; si un BLOCKING necesita un archivo fuera de lo tuyo, anótalo en «Pedidos al orquestador» y no lo toques. Si no hay BLOCKING de tus áreas, escribe el reporte («nada que arreglar») y termina.
**Archivos que son tuyos:** {archivos}
**Lee además:** `work/out/E2E-RM.txt` (y `E2E-RM2.txt` si existe).
Arregla CADA BLOCKING de tus áreas con el cambio mínimo y su prueba. **Escribe el reporte en los primeros 10 minutos y actualízalo**; no corras la e2e completa (la corre la cadena), solo los specs afectados. {E2E}
En el reporte, tabla hallazgo → arreglado (archivo:línea) / no reproducido (evidencia).""", 'la cadena corre la e2e completa y la re-revisión RM3 ‖ RM5.')

XM10 = arreglo('XM10', '`[sql]` `[datos]` `[e2e]`', '`supabase/**` (SQL solo en una migración NUEVA `supabase/migrations/20261205000032_arreglos_consultas.sql` con su pgTAP `supabase/tests/28_arreglos_consultas.sql`; nunca edites la 31), `src/data/**`, `src/auth/**`, `e2e/**`. **Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos.', '`work/out/RM3-v1/report.md`')
XM11 = arreglo('XM11', '`[planes]` `[paciente]` `[chat]` `[nutri-admin]` `[docs]`', '`src/pages/**`, `src/components/**`, `src/App.tsx`, `FASES.md`, `docs/entrega/**`. NADA de `supabase/**`, `src/data/**`, `src/auth/**`, `e2e/**` (XM10). **No hagas `db reset`** (XM10 usa la base).', '`work/out/RM5-v1/report.md`')

RM1 = rev('RM1', 'base y seguridad', 'migración 31 (y 32 si existe):\n- consultas: suma al aprobar, `SIN_CONSULTAS` (también con aprobación automática y por RPC directa), descuento al pedir, devolución al rechazar y al cancelar (una sola vez), recetas sin límite sin romper la entrega;\n- funciones redefinidas: comparar con su versión anterior (`git diff` contra la última definición) que no se perdió ninguna regla;\n- `request_nutritionist`: cada error, actualizar la abierta, índice único;\n- solicitud dirigida fuera de la bolsa ajena; aceptar solo el dirigido; cupo;\n- RLS e hilo: paciente, nutricionista dirigido y admin sí; tercero y otro nutricionista no; admin sigue SIN leer chats de citas; nadie escribe directo; `anon` sin nada nuevo;\n- avisos sin duplicar; fase 2 apagada;\n- repo y mock iguales a la base.\nGates y la e2e completa.', 'E2E-RM.txt')
RM2 = rev('RM2', 'pantallas del paciente', 'a 360 y 1280 con la base local (fases dentro de una transacción con rollback, o con el candado de `e2e/helpers.ts` dejándolas como estaban; si no puedes, revisado en código). Otro revisor (RM4) mira lo del nutricionista y la admin:\n- planes: 2 pasos, beneficios, comprobante sin número;\n- plan activo: consultas y beneficios, sin recetas;\n- `AgendarCita` con saldo y con 0;\n- «Tu nutricionista»: cada estado, vitrina, `SolicitarNutricionista` → `/solicitudes/<id>`;\n- menú «Solicitudes», `/solicitudes` (bandeja, vacío), `/solicitudes/:id` como paciente;\n- lo de la ronda 21 (psicólogos, citas, chat) sigue bien; portadas y animaciones; sin scroll horizontal ni errores de consola.\nCapturas en `work/out/RM2/`.', 'E2E-RM.txt')
RM4 = rev('RM4', 'pantallas del nutricionista y de la administración', 'a 360 y 1280 con la base local (mismas reglas de fases que RM2, que mira lo del paciente a la vez):\n- `/nutri/solicitudes`: «Solicitudes para ti» y la bolsa; `/solicitudes/:id` como nutricionista: responder, aceptar, rechazar con mensaje, chat cerrado;\n- `/admin/solicitudes`: lista, contador en menú e inicio, abrir y responder como «Administración VITGO»; la admin no acepta por el nutricionista;\n- Admin → Planes «Consultas al mes»;\n- tercero y otro nutricionista → «No tienes acceso»;\n- sin scroll horizontal ni errores de consola.\nCapturas en `work/out/RM4/`.', 'E2E-RM.txt')
RM3 = rev('RM3', 're-revisión de base y seguridad', 'cada BLOCKING de RM1: ¿arreglado de verdad? (mide). Gates y la e2e más reciente (`E2E-RM2.txt`) en verde. Otro revisor (RM5) re-revisa lo de RM2 y RM4 a la vez.', 'E2E-RM2.txt', '`work/out/{RM1,RM3-v1}/report.md` que existan, ')
RM5 = rev('RM5', 're-revisión de pantallas', 'cada BLOCKING de RM2 y RM4: ¿arreglado de verdad? (mide en el navegador a 360 y 1280). Gates y la e2e más reciente (`E2E-RM2.txt`) en verde. Otro revisor (RM3) re-revisa lo de RM1 a la vez.', 'E2E-RM2.txt', '`work/out/{RM2,RM4,RM5-v1}/report.md` que existan, ')

ALL = dict(XM1=XM1, XM2=XM2, XM3=XM3, XM4=XM4, XM5=XM5, XM6=XM6, XM7=XM7, XM8=XM8, XM9=XM9, XM10=XM10, XM11=XM11, RM1=RM1, RM2=RM2, RM3=RM3, RM4=RM4, RM5=RM5)
RM6 = rev('RM6', 'revisión final: base, datos y pruebas', 'TODO lo que cambió desde la última revisión (`git log --oneline 096320c..main`): migración 32 (`list_open_care_requests` con `nutritionist_id`; mismo filtro y permisos que la 31) y su pgTAP 28; `ProfesionalesTab` con la vitrina también con la solicitud de la bolsa; `ListasCitas` (orden del historial sin `updated_at`); e2e de `solicitudes`, `semana`, `helpers`. Confirma con SQL en transacción y rollback lo de la 32, que ningún BLOCKING de `work/out/{RM3,RM5}/report.md` sigue abierto, y que la e2e completa (`E2E-RM3.txt`) está verde (el intermitente conocido `e2e/fase1.spec.ts:49` no bloquea si pasa solo). Otro revisor (RM7) mira las pantallas a la vez.', 'E2E-RM3.txt', '`work/out/{RM1,RM2,RM4,RM3,RM5}/report.md`, ')
RM7 = rev('RM7', 'revisión final: pantallas', 'a 360 y 1280 con la base local (fases dentro de una transacción con rollback o con el candado de `e2e/helpers.ts`): paciente recién suscrito ve la espera de la bolsa Y la vitrina, solicita con mensaje → `/solicitudes/<id>`; nutricionista ve «Solicitudes para ti» y acepta; admin responde en `/admin/solicitudes`; `/psico` con 2+ citas en el historial ya no queda en blanco; plan activo con consultas y beneficios; menú «Solicitudes». Sin scroll horizontal ni errores de consola. Otro revisor (RM6) mira la base a la vez. Capturas en `work/out/RM7/`.', 'E2E-RM3.txt', '`work/out/{RM2,RM4,RM5}/report.md`, ')
ALL.update(RM6=RM6, RM7=RM7)
for k, v in ALL.items():
    (OUT / f'{k}.md').write_text(v)
print('ok', len(ALL))
