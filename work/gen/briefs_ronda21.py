# Ronda 21 (04/12/2026): psicólogos con cuenta, citas que aprueba el profesional, chat por cita y aprobación automática.
from pathlib import Path
OUT = Path(__file__).resolve().parents[1] / 'briefs'

COMUN = '''**Proyecto:** VITGO (antes «Activa GYE»), React 19 + TypeScript + Vite + Tailwind v4 + `react-router` (importa SIEMPRE desde `'react-router'`), Supabase (Postgres con RLS y funciones `security definer`). Íconos `lucide-react` (sin logos de marca). Tests: Vitest + Testing Library con `vi.mock` del repo; pgTAP en `supabase/tests/`; e2e Playwright en `e2e/`.
**Lee primero:** `work/TOKEN-PROTOCOL.md` (reglas y gates, obligatorio); `docs/superpowers/plans/2026-12-04-ronda21-psicologos-citas.md` (DISEÑO + plan con INTERFACES EXACTAS: manda; úsalas tal cual, otros agentes dependen de ellas); `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md`; `docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md`; `docs/superpowers/specs/2026-11-29-transferencia-y-semana-siempre.md`. Regla de fases: con una fase apagada sus vistas NO se ven (ni enlaces, ni tarjetas, ni «Próximamente»); la URL abierta a mano muestra `PhaseGate` con salida. `git log --oneline -12`.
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
**Lee:** `docs/superpowers/plans/2026-12-04-ronda21-psicologos-citas.md`, `work/out/{{XA1,XA2,XA3,XA4,XA5,XA6,XA7,XA8,XA9,XA10,XA11}}/report.md` que existan, `work/out/gate-*.txt` y `work/out/{e2efile}` (suite e2e completa ya medida sobre este main: no la repitas). {extra_lee}Commits a revisar: los de XA1..XA11 (`git log --oneline -20`, `git log -p`).
**Alcance:** {alcance}
**NO hagas** `db reset`/`start`/`stop` ni la suite e2e completa. SQL: `docker exec supabase_db_activa-gye psql -U postgres -c "begin; ...; rollback;"` (con `set local role authenticated; set local request.jwt.claims = '{{"sub":"<uid>","role":"authenticated"}}';`). Navegador: TU preview en `$E2E_PORT` (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`), script Playwright propio en `work/out/{id_}/`, capturas a 360 y 1280; mátalo por PID. Cuentas: `docs/entrega/CUENTAS-DE-PRUEBA.md` y `supabase/seed.sql` (el psicólogo de prueba `psicologo@activagye.test` lo agrega XA1). No cambies `app_settings` fuera de una transacción con rollback (otro revisor trabaja a la vez); lo que necesite fase 2 encendida y no puedas medir, revísalo en el código y anótalo como «revisado en código».
**Intenta romper:** busca pruebas debilitadas (aserciones quitadas, `.first()` de parche, timeouts inflados, `test.skip` nuevos).
**Veredicto:** `## Verdict: **SHIP**` o `## Verdict: **DO NOT SHIP**` (inglés, exacto). DO NOT SHIP solo por: algo de «Lo que no debe pasar» del plan; agendar sin suscripción vigente (UI o RPC directa); agendar con un perfil de demostración; cita con un nutricionista no asignado; un tercero o la admin que lee una cita o su chat; `anon` con algo más que `list_psychologists`; `role`, `preferred_psychologist`, `nutri_status`, `auto_approve` o `auto_reply` cambiables sin su RPC; psicólogo con permisos de nutricionista o admin; escribir en un chat cerrado; aprobación automática que no aprueba al instante, pone otra hora o no marca `is_auto`; algo de psicólogos con la fase 3 apagada o citas con nutricionista con la fase 2 apagada; mock de Vitest que no reproduce la base real; regresión del registro de paciente o nutricionista, Pagos, «Suscribirme», Profesionales, Aprobaciones, «Guía de hoy», portadas o animaciones de las rondas 19–20; botón sin acción; pantalla sin salida; crash; gate rojo; e2e rojo por la app o prueba rota; scroll horizontal a 360 px; prueba debilitada. El e2e intermitente conocido `e2e/fase1.spec.ts:49` (cupos) NO bloquea si al correrlo solo pasa. Luego `BLOCKING` (archivo:línea + cómo reproducir + arreglo sugerido, área `[sql]` `[datos]` `[paciente]` `[chat]` `[panel]` `[registro]` `[e2e]` `[docs]` `[docs]`) / `non-blocking` / `no revisado`.
**Última línea:** `NEXT: el orquestador lee {id_}.`
'''

NO_RESET = '**No hagas `db reset`** ni `supabase test db` (otros usan la base).'

XA1 = impl('XA1', 'SQL: rol psicólogo, citas, chat y aprobación automática', f"""**Archivos que son tuyos (solo estos):** `supabase/migrations/20261204000029_psicologos_citas.sql`, `supabase/tests/25_psicologos_citas.sql`, `supabase/seed.sql` (SOLO para agregar la cuenta de prueba del psicólogo). NADA de `src/**` (XA2).
**Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos.
**Lee:** el plan, secciones 1, 2, 4, 5b y **6 (manda: nombres, firmas, errores, avisos, RLS, grants)**; `supabase/migrations/20261201000028_profesionales_aprobaciones_fases.sql` (`requested_role`, `nutri_status`, `admin_review_nutri`, columnas congeladas, `notify`, `phase_on`, `is_admin`, errores P0001); `20261201000025_pagos_planes_nutricionista.sql` (suscripción vigente); el trigger de alta de `profiles`; el `check` de `profiles.role`; `supabase/seed.sql` (patrón de las cuentas `nutri@activagye.test`).

## Qué construir
- La sección 6 del plan, EXACTA:
  - rol `psicologo` en el `check`, alta con `account_type = 'psicologo'` solo con `phase_on(3)`, columnas `specialty`, `years_experience`, `bio`;
  - `admin_review_nutri` con la MISMA firma pone `role = requested_role`;
  - `preferred_psychologist`, `auto_approve`, `auto_reply` congeladas para `update` directo (como las de la migración 28);
  - tablas `appointments` y `appointment_messages` (con `event` e `is_auto`), RLS: solo los dos participantes leen; nadie escribe directo; la admin NO lee;
  - todas las RPC de la sección 6 con sus errores, incluida la rama de **aprobación automática** de `request_appointment` (aprobada al instante, `scheduled_at` el día preferido 09:00/15:00 `America/Guayaquil`, mensaje del profesional con `auto_reply`, `event 'aprobada'`, `is_auto true`, avisos a los dos);
  - `set_my_auto_approval` y `my_auto_approval`;
  - avisos `cita` sin duplicar los no leídos de la misma cita;
  - grants: `anon` SOLO `list_psychologists`.
- Seed: cuenta `psicologo@activagye.test`, contraseña `ActivaPsico2026!`, rol `psicologo` aprobado, con especialidad y años, igual que la cuenta del nutricionista (id `00000000-0000-4000-8000-000000000006` si está libre).
- pgTAP: todo lo que pide la sección 6 (bloqueos, privacidad, chat cerrado, límites, fase apagada, `anon`, aprobación automática con la hora correcta e `is_auto`, columnas congeladas).
- En el reporte, para XA2: las firmas exactas y la forma JSON que devuelve cada RPC.""", 'la cadena une y lanza R2 (XA3 ‖ XA4 ‖ XA9 ‖ XA5 ‖ XA7).')

XA2 = impl('XA2', 'datos TS: tipos, repo, mock, registro y rol', f"""**Archivos que son tuyos (solo estos):** `src/data/**` (tipos, supabase, mock, errores) y sus tests; `src/auth/**` (rol `psicologo` en el tipo de rol y en los guardas por rol, alta con `account_type = 'psicologo'`, `specialty` y `years_experience` en `raw_user_meta_data`, sesión con los campos nuevos). Si algo existente deja de compilar por los tipos, cambio mínimo. NADA de `supabase/**` (XA1), `src/pages/**`, `src/components/**`. {NO_RESET}
**Lee:** el plan, secciones 1, 6 y **7 (manda)**; `src/data/supabase/care.ts`, `plan.ts`, `account.ts` (patrón de rpc y errores); `src/data/mock/*`; `src/auth/*`.

## Qué construir
- La sección 7 del plan, EXACTA: tipos `Psychologist`, `Appointment`, `AppointmentSummary`, `AppointmentMessage` (con `is_auto`), `AutoApproval`, y cada método del repo (supabase y mock), incluidos `getMyAutoApproval` y `setMyAutoApproval`. Los argumentos de rpc con los nombres de la sección 6 (`p_professional`, `p_kind`, `p_date`, `p_slot`, `p_mode`, `p_message`, `p_id`, `p_approve`, `p_at`, `p_on`, `p_reply`).
- Registro con `account_type 'psicologo'` y perfil con `specialty`, `years_experience`, `bio`.
- El mock aplica las MISMAS reglas que la base: sin suscripción → `SIN_SUSCRIPCION`; fecha fuera de mañana..60 días → `CITA_FECHA`; mensaje fuera de rango → `CITA_MENSAJE`; chat cerrado → `CHAT_CERRADO`; un tercero → `NO_PERMITIDO`; **aprobación automática** (cita aprobada al instante con 09:00/15:00 y mensaje `is_auto`); guarda el preferido.
- Textos de error en español en `errors.ts` para cada código de la sección 6.
- Vitest de cada método (argumentos exactos de la rpc, mapeo, errores) y del mock (incluida la aprobación automática).""", 'la cadena une y lanza R2 (XA3 ‖ XA4 ‖ XA9 ‖ XA5 ‖ XA7).')

XA3 = impl('XA3', 'paciente: vitrina, AgendarCita, Mis citas, cita con el nutricionista, planes', f"""**Archivos que son tuyos (solo estos):** `src/components/psicologia/**` (`PsicologoCard.tsx`, nuevo `AgendarCita.tsx`, nuevo `MisCitas.tsx`) y sus tests; `src/pages/PsicologiaPage.tsx` (SOLO la lista, la franja y la etiqueta de demostración; la portada animada NO se toca) y su test; `src/components/panel/ProfesionalesTab.tsx` (y su test); `src/components/pagos/PlanesYPago.tsx` (SOLO la línea de fase 3) y su test. NADA de `src/App.tsx`, `src/pages/citas/**`, `src/pages/psico/**`, `src/components/citas/**`, `src/components/layout/**` (XA4, XA9), `src/pages/RegistroPage.tsx`, `src/pages/PerfilEditarPage.tsx`, `src/pages/admin/**` (XA5), `src/data/**`, `src/auth/**`, `supabase/**`. {NO_RESET}
**Lee:** el plan, secciones **2 y 3 (mandan, con sus textos EXACTOS)** y 7 (repo); `src/components/profile/ConfirmDialog.tsx` (diálogo y foco); `src/components/panel/ProfesionalesTab.tsx` (`suscripcionVigente`, «Tu nutricionista»); `src/auth/AuthContext.tsx`; `src/data/psicologos.ts` (perfiles de demostración).

## Qué construir
- Vitrina: `repo.listPsychologists()`; si viene vacía, los 6 de demostración con «Perfiles de demostración» y «Pronto disponible» deshabilitado (nunca agendan).
- Tarjeta real: los 4 estados de la tabla de la sección 2, «Tu psicólogo», sin WhatsApp ni `wa.me`.
- La franja de `/psicologia` y la línea de `PlanesYPago` solo con fase 3.
- `AgendarCita({{ profesional, tipo, onDone }})` como en la sección 3; al enviar, `navigate('/citas/' + id)` (la ruta ya existe en main; la página la hace XA4, no la toques).
- En Profesionales: «Agendar cita con tu nutricionista» (fase 2, suscripción vigente, nutricionista asignado) y «Mis citas» (`MisCitas`) con sus estados y «Abrir chat» → `/citas/:id`.
- Con la fase 3 apagada nada de psicólogos; con la fase 2 apagada nada de citas con nutricionista (los tests lo comprueban).
- Vitest: cada estado de la tarjeta, demostración sin agendar, el diálogo (validación, envío y navegación, error, foco/Escape), Mis citas (vacío, lista, estados), la cita con el nutricionista, la franja, la línea de planes con y sin fase 3. {E2E}""", 'la cadena une y lanza R3 (XA6 ‖ XA10).')

XA4 = impl('XA4', 'la cita y su chat (/citas/:id)', f"""**Archivos que son tuyos (solo estos):** `src/pages/citas/CitaPage.tsx` (reemplaza el esqueleto) y su test; `src/components/citas/ChatCita.tsx`, `src/components/citas/PanelResponder.tsx`, `src/components/citas/EncabezadoCita.tsx` (nuevos) y sus tests. NADA de `src/App.tsx`, `src/components/layout/**`, `src/pages/psico/**`, `src/pages/nutri/**`, otros archivos de `src/components/citas/**` (XA9), `src/components/psicologia/**`, `src/components/panel/**`, `src/pages/PsicologiaPage.tsx` (XA3), `src/pages/RegistroPage.tsx`, `src/pages/PerfilEditarPage.tsx`, `src/pages/admin/**` (XA5), `src/data/**`, `src/auth/**`, `supabase/**`. {NO_RESET}
**Rutas ya en main (commit «esqueletos»):** `src/App.tsx` ya tiene `/citas/:id` → `src/pages/citas/CitaPage.tsx`, `/psico` → `src/pages/psico/PsicoPage.tsx` y `/nutri/citas` → `src/pages/nutri/CitasPage.tsx`, las tres como esqueleto `return null`. Reemplaza SOLO los esqueletos que te tocan.
**Lee:** el plan, sección **4 (manda, con sus textos EXACTOS)**, 5b (etiqueta «Respuesta automática») y 7 (repo); `src/components/profile/ConfirmDialog.tsx`; `src/pages/NotificacionesPage.tsx` (cargando/vacío/error).

## Qué construir
- `/citas/:id`: solo participantes (otro → «No tienes acceso» con salida); encabezado (otro participante con foto o inicial, tipo, fecha o hora aprobada, modalidad, estado).
- Panel del profesional con la cita pendiente: «Aprobar» (fecha y hora por defecto el día preferido a las 9:00 en la mañana o a las 15:00 en la tarde + mensaje obligatorio) y «Rechazar» (mensaje obligatorio).
- «Cancelar» (paciente o profesional; pendiente o aprobada que no pasó) con `ConfirmDialog` y mensaje.
- Chat: burbujas propias a la derecha (azul) y ajenas a la izquierda (blanco) con hora; etiqueta de evento; **etiqueta «Respuesta automática»** en los mensajes con `is_auto`; campo 1..1000 + «Enviar»; «Esta conversación está cerrada»; actualiza al abrir, en `visibilitychange` (limpia el listener) y con «Actualizar»; baja al último mensaje; bien a 360 px.
- Vitest: acceso negado, aprobar (valores por defecto), rechazar, cancelar, enviar, validaciones, chat cerrado, «Respuesta automática» visible, `visibilitychange`, error con «Reintentar». {E2E}""", 'la cadena une y lanza R3 (XA6 ‖ XA10).')

XA9 = impl('XA9', 'paneles del profesional, aprobación automática, menú y contador', f"""**Archivos que son tuyos (solo estos):** `src/pages/psico/PsicoPage.tsx` y `src/pages/nutri/CitasPage.tsx` (reemplaza los esqueletos) y sus tests; `src/components/citas/ListasCitas.tsx`, `src/components/citas/AprobacionAutomatica.tsx`, `src/components/citas/useCitasPendientes.ts` (nuevos) y sus tests; `src/App.tsx` (SOLO la guarda de `/psico`: rol `psicologo` + fase 3, y la fase 2 de `/nutri/citas`); `src/components/layout/Header.tsx` (SOLO el menú del psicólogo «Mis citas» y «Mi perfil», el enlace «Citas» del nutricionista y el contador) y su test; `src/pages/nutri/TableroPage.tsx` (SOLO el enlace «Citas») y su test. NADA de `src/pages/citas/**`, `ChatCita`, `PanelResponder`, `EncabezadoCita` (XA4), `src/components/psicologia/**`, `src/components/panel/**`, `src/pages/PsicologiaPage.tsx` (XA3), `src/pages/RegistroPage.tsx`, `src/pages/PerfilEditarPage.tsx`, `src/pages/admin/**` (XA5), `src/data/**`, `src/auth/**`, `supabase/**`. {NO_RESET}
**Rutas ya en main (commit «esqueletos»):** `src/App.tsx` ya tiene `/citas/:id` → `src/pages/citas/CitaPage.tsx`, `/psico` → `src/pages/psico/PsicoPage.tsx` y `/nutri/citas` → `src/pages/nutri/CitasPage.tsx`, las tres como esqueleto `return null`. Reemplaza SOLO los esqueletos que te tocan.
**Lee:** el plan, secciones **5 y 5b (mandan, con sus textos EXACTOS)** y 7 (repo); `src/App.tsx`; `src/auth/guards.tsx`; `src/components/layout/Header.tsx`; `src/pages/nutri/SolicitudesPage.tsx` (estilo de listas del nutricionista).

## Qué construir
- `/psico` (rol psicólogo, fase 3) y `/nutri/citas` (rol nutricionista, fase 2): «Solicitudes», «Próximas citas», «Historial» con «Abrir chat» → `/citas/:id` y sus vacíos.
- En los dos, la sección **«Aprobación automática»** de la 5b: interruptor, «Respuesta automática» 3..500 con el texto por defecto EXACTO, «Guardar», ayuda; `repo.getMyAutoApproval` / `repo.setMyAutoApproval`; estado guardado y error.
- Menú y contador de `pendingAppointmentsCount`; enlace «Citas» en el Tablero del nutricionista.
- Fase apagada → `PhaseGate` con salida; otro rol → la guarda de hoy.
- Vitest: listas y vacíos, aprobación automática (cargar, validar, guardar, error), menú y contador por rol, guardas. {E2E}""", 'la cadena une y lanza R3 (XA6 ‖ XA10).')

XA5 = impl('XA5', 'registro «Soy psicólogo», perfil del profesional y Aprobaciones', f"""**Archivos que son tuyos (solo estos):** `src/pages/RegistroPage.tsx` y su test; `src/pages/PerfilEditarPage.tsx` y su test; `src/pages/admin/AdminAprobacionesPage.tsx` y su test; componentes nuevos en `src/components/profile/` o `src/components/admin/` que solo uses tú (p. ej. `CamposProfesional.tsx`, `FilaProfesionalPendiente.tsx`) y sus tests. NADA de `src/App.tsx`, `src/components/layout/**`, `src/pages/citas/**`, `src/pages/psico/**`, `src/pages/nutri/**`, `src/components/citas/**` (XA4, XA9), `src/components/psicologia/**`, `src/components/panel/**` (XA3), `src/data/**`, `src/auth/**`, `supabase/**`. {NO_RESET}
**Lee:** el plan, sección **1 (manda, con sus textos EXACTOS)** y 7 (repo y registro); `src/pages/RegistroPage.tsx` (opción «Soy nutricionista» de hoy y `?tipo=`); `src/pages/admin/AdminAprobacionesPage.tsx`.

## Qué construir
- Registro: tercera opción «Soy psicólogo» solo con la fase 3, con su texto, «Especialidad» (3..80, obligatorio) y «Años de experiencia» (0..60); `?tipo=psicologo` la abre; el registro de paciente y de nutricionista no cambia.
- Perfil → Editar: «Especialidad» y «Años de experiencia» si el rol es psicólogo; «Sobre mí» (bio ≤300) si es psicólogo o nutricionista; nada nuevo para pacientes ni admin.
- Aprobaciones: «Nutricionistas por aprobar» → «Profesionales por aprobar», con el rol pedido («Nutricionista»/«Psicólogo») y la especialidad; botones y contador iguales.
- Vitest: la opción con y sin fase 3, validaciones, `?tipo=psicologo`, el alta llama al repo con `account_type 'psicologo'` y los campos; los campos de perfil por rol; Aprobaciones con los dos roles. {E2E}""", 'la cadena une y lanza R3 (XA6 ‖ XA10).')

XA6 = impl('XA6', 'e2e: vitrina, cita, chat y aprobación automática', f"""**Archivos que son tuyos (solo estos):** nuevo `e2e/citas-chat.spec.ts`; y los e2e existentes que esperen el WhatsApp de la tarjeta del psicólogo o el título «Nutricionistas por aprobar» (cambio mínimo al estado nuevo, sin debilitar). NADA de `e2e/citas-registro.spec.ts` (XA10). {NO_RESET} (la cadena ya aplicó la migración 29).
**Lee:** la sección «e2e (XA6)» del plan (manda); `supabase/seed.sql` (cuentas `usuario@`, `nutri@`, `psicologo@`, `admin@activagye.test`) y `docs/entrega/CUENTAS-DE-PRUEBA.md`; `e2e/helpers.ts` (`fijarFases`, `conCandadoDeFases`, `ingresar`, `registrar`); `e2e/pagos.spec.ts` y `e2e/aprobaciones.spec.ts` (cómo un paciente queda suscrito).

## Qué construir
Los pasos **1, 2, 3 y 3b** de la sección «e2e (XA6)» (el 3b: el psicólogo activa la aprobación automática, el paciente pide otra cita y la ve «Aprobada» al instante con «Respuesta automática»; al final se desactiva). Otro agente (XA10) hace los pasos 4–7 a la vez: usa pacientes registrados en TU spec (correos únicos) para no chocar. Candado de fases; deja las fases como estaban. Nada de `waitForTimeout` largos: espera por texto o rol. {E2E}""", 'la cadena corre la e2e completa y las revisiones RA1 ‖ RA2 ‖ RA4.')

XA10 = impl('XA10', 'e2e: cita con nutricionista, acceso ajeno, registro de psicólogo y fase apagada', f"""**Archivos que son tuyos (solo estos):** nuevo `e2e/citas-registro.spec.ts`. NADA más (XA6 tiene `e2e/citas-chat.spec.ts` y los e2e existentes). {NO_RESET} (la cadena ya aplicó la migración 29).
**Lee:** la sección «e2e (XA6)» del plan (manda); `supabase/seed.sql` y `docs/entrega/CUENTAS-DE-PRUEBA.md`; `e2e/helpers.ts`; `e2e/pagos.spec.ts` y `e2e/aprobaciones.spec.ts` (paciente suscrito, nutricionista asignado, aprobación de nutricionista).

## Qué construir
Los pasos **4, 5, 6 y 7** de la sección «e2e (XA6)»: cita con el nutricionista asignado que la rechaza con mensaje y el chat queda cerrado; un tercero en `/citas/:id` ve «No tienes acceso»; registro «Soy psicólogo» pendiente y la admin lo aprueba en «Profesionales por aprobar»; con la fase 3 apagada no hay psicólogos ni «Soy psicólogo». Otro agente (XA6) corre a la vez: usa cuentas registradas en TU spec (correos únicos). Candado de fases; deja las fases como estaban. Nada de `waitForTimeout` largos. {E2E}""", 'la cadena corre la e2e completa y las revisiones RA1 ‖ RA2 ‖ RA4.')

XA7 = impl('XA7', 'documentación', f"""**Archivos que son tuyos (solo estos):** `FASES.md`, `docs/entrega/**`. NADA más. {NO_RESET}

## Qué construir
- `FASES.md`: fase 3 con psicólogos con cuenta propia (registro «Soy psicólogo», aprobación en Aprobaciones, panel `/psico`), vitrina abierta y acciones solo con suscripción vigente (cualquier plan pagado); fase 2 con citas con el nutricionista asignado.
- Citas: el paciente pide (día, franja, modalidad, mensaje); el profesional aprueba con hora y mensaje o rechaza con mensaje; chat por cita (no es tiempo real: se actualiza al abrir, al volver a la pestaña o con «Actualizar»); avisos; «Mis citas»; la administración NO lee los chats.
- **Aprobación automática:** qué hace, dónde se activa, que es una regla fija (no IA, no bot, no tiempo real).
- (Corres a la vez que las pantallas: documenta el plan, no el código.)
- `docs/entrega/CUENTAS-DE-PRUEBA.md`: la cuenta `psicologo@activagye.test` de la base LOCAL (lee la contraseña de `supabase/seed.sql`).
- Manual corto para la administración: aprobar psicólogos.
- NUNCA pongas correos reales.""", 'la cadena une y lanza R3 (XA6 ‖ XA10).')

def arreglo(id_, areas, archivos, rev_v1):
    return impl(id_, f'arreglos de la revisión ({areas})', f"""**Solo los BLOCKING de las áreas {areas}** de `work/out/RA1/report.md`, `work/out/RA2/report.md` y `work/out/RA4/report.md` (en la segunda vuelta: `{rev_v1}`). Otro agente arregla las demás áreas a la vez; si un BLOCKING necesita un archivo fuera de lo tuyo, anótalo en «Pedidos al orquestador» y no lo toques. Si no hay BLOCKING de tus áreas, escribe el reporte («nada que arreglar») y termina.
**Archivos que son tuyos:** {archivos}
**Lee además:** `work/out/E2E-RA.txt` (y `E2E-RA2.txt` si existe).
Arregla CADA BLOCKING de tus áreas con el cambio mínimo y su prueba. {E2E}
En el reporte, tabla hallazgo → arreglado (archivo:línea) / no reproducido (evidencia).""", 'la cadena corre la e2e completa y la re-revisión RA3 ‖ RA5.')

XA8 = arreglo('XA8', '`[sql]` `[datos]` `[e2e]`', '`supabase/**` (SQL solo en una migración NUEVA `supabase/migrations/20261204000030_arreglos_citas.sql` con su pgTAP `supabase/tests/26_arreglos_citas.sql`; nunca edites la 29), `src/data/**`, `src/auth/**`, `e2e/**`. **Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos.', '`work/out/RA3-v1/report.md`')
XA11 = arreglo('XA11', '`[paciente]` `[chat]` `[panel]` `[registro]` `[docs]`', '`src/pages/**`, `src/components/**`, `src/App.tsx`, `FASES.md`, `docs/entrega/**`. NADA de `supabase/**`, `src/data/**`, `src/auth/**`, `e2e/**` (XA8). **No hagas `db reset`** (XA8 usa la base).', '`work/out/RA5-v1/report.md`')

RA1 = rev('RA1', 'base y seguridad', 'migración 29 (y 30 si existe):\n- cada RPC con sus ramas y errores; suscripción vigente exigida en el servidor; sin citas con perfiles de demostración ni con un nutricionista no asignado; fechas en Guayaquil;\n- rol `psicologo`: alta solo con fase 3, `admin_review_nutri` con la misma firma, sin permisos de nutricionista ni admin (revisa cada RLS que use `role`);\n- RLS de `appointments` y `appointment_messages`: solo los dos participantes; la admin no lee; nadie escribe directo; `anon` solo `list_psychologists` (`has_function_privilege`, `has_table_privilege`);\n- columnas congeladas (`role`, `nutri_status`, `preferred_psychologist`, `auto_approve`, `auto_reply`);\n- aprobación automática: estado, hora 09:00/15:00 Guayaquil, `is_auto`, avisos; solo solicitudes nuevas;\n- chat cerrado; avisos sin duplicar;\n- fase 3 / fase 2 apagadas;\n- repo y mock iguales a la base (argumentos y reglas).\nGates y la e2e completa.', 'E2E-RA.txt')
RA2 = rev('RA2', 'pantallas: visitante, paciente, registro y aprobaciones', 'a 360 y 1280 con la base local (fases dentro de una transacción con rollback, o con el candado de `e2e/helpers.ts` dejándolas como estaban; si no puedes, revisado en código). Otro revisor (RA4) mira el chat y los paneles del profesional:\n- visitante en `/psicologia` → candados y destinos; demostración solo sin psicólogos aprobados («Pronto disponible»);\n- paciente sin suscripción → «Suscribirme»; franja; línea de `PlanesYPago`;\n- paciente suscrito → «Agendar cita» (diálogo, validación, foco/Escape) → llega a `/citas/:id`; «Tu psicólogo»; Mis citas; cita con el nutricionista;\n- registro «Soy psicólogo» (con y sin fase 3), Perfil → Editar por rol, Aprobaciones «Profesionales por aprobar»;\n- portadas animadas de Inicio y Psicología siguen bien; sin scroll horizontal ni errores de consola.\nCapturas en `work/out/RA2/`.', 'E2E-RA.txt')
RA4 = rev('RA4', 'pantallas: chat de la cita y paneles del profesional', 'a 360 y 1280 con la base local (mismas reglas de fases que RA2, que mira lo del paciente a la vez):\n- `/citas/:id` como paciente y como profesional: encabezado, aprobar (hora por defecto), rechazar, cancelar, ida y vuelta de mensajes, chat cerrado, «Actualizar» y al volver a la pestaña, «Respuesta automática»;\n- tercero → «No tienes acceso» con salida;\n- psicólogo en `/psico` y nutricionista en `/nutri/citas`: listas, vacíos, **aprobación automática** (activar, cita aprobada al instante con 09:00/15:00 y «Respuesta automática», desactivar), menú y contador; avisos en la campanita sin duplicar;\n- un psicólogo no entra a `/nutri` ni a `/admin`;\n- sin scroll horizontal ni errores de consola.\nCapturas en `work/out/RA4/`.', 'E2E-RA.txt')
RA3 = rev('RA3', 're-revisión de base y seguridad', 'cada BLOCKING de RA1: ¿arreglado de verdad? (mide). Gates y la e2e más reciente (`E2E-RA2.txt`) en verde. Otro revisor (RA5) re-revisa lo de RA2 y RA4 a la vez.', 'E2E-RA2.txt', '`work/out/{RA1,RA3-v1}/report.md` que existan, ')
RA5 = rev('RA5', 're-revisión de pantallas', 'cada BLOCKING de RA2 y RA4: ¿arreglado de verdad? (mide en el navegador a 360 y 1280). Gates y la e2e más reciente (`E2E-RA2.txt`) en verde. Otro revisor (RA3) re-revisa lo de RA1 a la vez.', 'E2E-RA2.txt', '`work/out/{RA2,RA4,RA5-v1}/report.md` que existan, ')

for k, v in dict(XA1=XA1, XA2=XA2, XA3=XA3, XA4=XA4, XA5=XA5, XA6=XA6, XA7=XA7, XA8=XA8, XA9=XA9, XA10=XA10, XA11=XA11, RA1=RA1, RA2=RA2, RA3=RA3, RA4=RA4, RA5=RA5).items():
    (OUT / f'{k}.md').write_text(v)
print('ok')
