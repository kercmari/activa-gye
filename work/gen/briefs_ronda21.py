# Ronda 21 (04/12/2026): psicólogos solo con suscripción y citas que confirma la administración.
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
**Lee:** `docs/superpowers/plans/2026-12-04-ronda21-psicologos-citas.md`, `work/out/{{XA1,XA2,XA3,XA4,XA5,XA6,XA7}}/report.md` que existan, `work/out/gate-*.txt` y `work/out/{e2efile}` (suite e2e completa ya medida sobre este main: no la repitas). {extra_lee}Commits a revisar: los de XA1..XA7 (`git log --oneline -20`, `git log -p`).
**Alcance:** {alcance}
**NO hagas** `db reset`/`start`/`stop` ni la suite e2e completa. SQL: `docker exec supabase_db_activa-gye psql -U postgres -c "begin; ...; rollback;"` (con `set local role authenticated; set local request.jwt.claims = '{{"sub":"<uid>","role":"authenticated"}}';`). Navegador: TU preview en `$E2E_PORT` (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`), script Playwright propio en `work/out/{id_}/`, capturas a 360 y 1280; mátalo por PID. Cuentas: `docs/entrega/CUENTAS-DE-PRUEBA.md`. No cambies `app_settings` fuera de una transacción con rollback (otro revisor trabaja a la vez); lo que necesite fase 2 encendida y no puedas medir, revísalo en el código y anótalo como «revisado en código».
**Intenta romper:** busca pruebas debilitadas (aserciones quitadas, `.first()` de parche, timeouts inflados, `test.skip` nuevos).
**Veredicto:** `## Verdict: **SHIP**` o `## Verdict: **DO NOT SHIP**` (inglés, exacto). DO NOT SHIP solo por: algo de «Lo que no debe pasar» del plan; agendar o elegir psicólogo sin suscripción vigente (UI o RPC directa); citas ajenas visibles o cancelables; `anon` con acceso; `preferred_psychologist` cambiable sin la RPC; algo de psicólogos/citas con la fase 3 apagada; mock de Vitest que no reproduce la base real; regresión de Pagos, «Suscribirme», Profesionales, Aprobaciones, «Guía de hoy», portadas o animaciones de las rondas 19–20; botón sin acción; pantalla sin salida; crash; gate rojo; e2e rojo por la app o prueba rota; scroll horizontal a 360 px; prueba debilitada. El e2e intermitente conocido `e2e/fase1.spec.ts:49` (cupos) NO bloquea si al correrlo solo pasa. Luego `BLOCKING` (archivo:línea + cómo reproducir + arreglo sugerido, área `[sql]` `[datos]` `[paciente]` `[admin]` `[e2e]` `[docs]`) / `non-blocking` / `no revisado`.
**Última línea:** `NEXT: el orquestador lee {id_}.`
'''











XA1 = impl('XA1', 'SQL: psicólogos, preferido y citas', f"""**Archivos que son tuyos (solo estos):** `supabase/migrations/20261204000029_psicologos_citas.sql`, `supabase/tests/25_psicologos_citas.sql`, y `supabase/seed.sql` SOLO si necesitas datos de prueba (no lo necesitas para los 6 psicólogos: van en la migración). NADA de `src/**` (XA2).
**Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos.
**Lee:** `supabase/migrations/20261201000028_profesionales_aprobaciones_fases.sql` (patrón de congelar una columna de `profiles`, `notify`, `phase_on`, `is_admin`, errores P0001), `20261201000025_pagos_planes_nutricionista.sql` (suscripción vigente), `src/data/psicologos.ts` (ids y nombres EXACTOS de los 6 perfiles).

## Qué construir
La sección «Base de datos» del plan, EXACTA (nombres, firmas, errores, avisos, RLS, grants: `anon` sin nada). El aviso a admins va a CADA `profiles` con `role = 'admin'`. Fechas en `America/Guayaquil`. Si la sesión del front lee `profiles` por una RPC con lista de columnas, agrega `preferred_psychologist` al final en una versión nueva (drop + create si cambia la forma) y anótalo en el reporte para XA2.
pgTAP con todo lo de «Pruebas pgTAP» del plan.""", 'la cadena une y lanza R2 (XA3 ‖ XA4).')

XA2 = impl('XA2', 'datos TS: citas y psicólogo preferido', f"""**Archivos que son tuyos (solo estos):** `src/data/**` (tipos, supabase, mock, errores) y sus tests; `src/auth/**` SOLO si la sesión necesita mapear `preferred_psychologist`. Si algo existente deja de compilar por los tipos, cambio mínimo. NADA de `supabase/**` (XA1), `src/pages/**`, `src/components/**`. **No hagas `db reset`** (XA1 usa la base).
**Lee:** la sección «TS» del plan; `src/data/supabase/care.ts`, `plan.ts`, `account.ts` (patrón de rpc y errores); `src/data/mock/*`.

## Qué construir
La sección «TS» del plan, EXACTA. Los argumentos de rpc con los nombres de la sección SQL (`p_psych`, `p_date`, `p_slot`, `p_mode`, `p_note`, `p_id`, `p_status`, `p_at`). El mock aplica las MISMAS reglas (sin suscripción vigente → `SIN_SUSCRIPCION`; fecha fuera de mañana..60 días → `CITA_FECHA`; >2 pendientes → `CITA_LIMITE`; etc.) y guarda el preferido. Textos de error en `errors.ts`.
Vitest de cada método nuevo (argumentos exactos de la rpc, mapeo, errores) y del mock.""", 'la cadena une y lanza R2 (XA3 ‖ XA4).')

XA3 = impl('XA3', 'paciente: tarjeta con candado, Agendar cita, Mis citas, franja y planes', f"""**Archivos que son tuyos (solo estos):** `src/components/psicologia/**` (con `PsicologoCard.tsx`, nuevo `AgendarCita.tsx`, nuevo `MisCitas.tsx`) y sus tests, `src/pages/PsicologiaPage.tsx` (SOLO la lista y la franja; la portada animada NO se toca) y su test, `src/components/panel/ProfesionalesTab.tsx` (sección Psicólogos) y su test, `src/components/pagos/PlanesYPago.tsx` (SOLO la línea de fase 3) y su test. NADA de `src/pages/admin/**`, `src/components/admin/**` (XA4), `src/data/**`, `supabase/**`. **No hagas `db reset`**.
**Lee:** el plan (secciones «Lo que ve cada persona», «Diálogo Agendar cita», «Mis citas»); `src/components/profile/ConfirmDialog.tsx` (diálogo y foco); `src/components/panel/ProfesionalesTab.tsx` (`suscripcionVigente`); `src/auth/AuthContext.tsx` (sesión y rol).

## Qué construir
Las secciones de paciente del plan, con sus textos EXACTOS: los 4 estados de la tarjeta (sin sesión, sin suscripción, con suscripción, nutri/admin), «Tu psicólogo», sin WhatsApp; `AgendarCita` (fecha mañana..60 días en Guayaquil, franja, modalidad, nota ≤300, enviar, estado en el lugar, errores); «Mis citas» con cancelar (ConfirmDialog); la franja de `/psicologia`; la línea en `PlanesYPago` solo con fase 3. Con fase 3 apagada: nada de esto (los tests lo comprueban).
Vitest: cada estado de la tarjeta, el diálogo (validación, envío, error, foco/Escape), Mis citas (vacío, lista, cancelar), la franja, la línea de planes con y sin fase 3. {E2E}""", 'la cadena une y lanza R3 (XA5 ‖ XA6).')

XA4 = impl('XA4', 'admin: Citas por confirmar', f"""**Archivos que son tuyos (solo estos):** `src/pages/admin/AdminAprobacionesPage.tsx` y su test, `src/components/admin/usePendingCount.ts` y su test, nuevos componentes en `src/components/admin/` (p. ej. `FilaCitaPendiente.tsx`, `ConfirmarCita.tsx`) y sus tests. NADA de `src/components/psicologia/**`, `src/components/panel/**`, `src/pages/PsicologiaPage.tsx` (XA3), `src/data/**`, `supabase/**`. **No hagas `db reset`**.
**Lee:** el plan (sección «Administración → Aprobaciones»); `src/components/admin/FilaSuscripcionPendiente.tsx` (estilo de fila y acciones).

## Qué construir
La tercera sección «Citas por confirmar» con sus textos EXACTOS: fila con paciente, psicólogo, día preferido y franja, modalidad, nota; «Confirmar» (fecha y hora final con el valor por defecto del plan, nota opcional) y «Cancelar» (nota obligatoria 3..300); vacío «No hay nada por aprobar»; error con «Reintentar». `usePendingCount` suma las citas pendientes. Si la fase 3 está apagada, la sección no aparece y el contador no las cuenta.
Vitest: la sección, confirmar, cancelar, validación de nota, vacío, error, contador.""", 'la cadena une y lanza R3 (XA5 ‖ XA6).')

XA5 = impl('XA5', 'e2e: psicólogos y citas', f"""**Archivos que son tuyos (solo estos):** nuevo `e2e/psicologos-citas.spec.ts`; y los e2e existentes que esperen el botón «Contactar» de WhatsApp en la tarjeta de psicólogo (cambio mínimo al estado nuevo, sin debilitar). **No hagas `db reset`** (la cadena ya aplicó la migración 29).
**Lee:** `docs/entrega/CUENTAS-DE-PRUEBA.md`, `e2e/helpers.ts` (`fijarFases`, `conCandadoDeFases`, `ingresar`, `registrar`), `e2e/pagos.spec.ts` y `e2e/aprobaciones.spec.ts` (cómo un paciente queda suscrito y el admin aprueba).

## Qué construir
Con la fase 3 encendida (candado de helpers; déjala como estaba):
1. Visitante en `/psicologia`: ve perfiles, cada tarjeta con «Suscríbete para agendar» que lleva a `/registro?tipo=paciente`; no hay enlace `wa.me`.
2. Paciente sin suscripción: «Suscribirme» → `/mi-panel?tab=pagos`.
3. Paciente suscrito (aprobado por admin como en `aprobaciones.spec.ts`): «Agendar cita» → pide una cita → «Solicitud enviada…» → «Tu psicólogo» en esa tarjeta → aparece en Mis citas como Pendiente.
4. Admin → Aprobaciones → «Citas por confirmar» → Confirmar → el paciente la ve «Confirmada · …» y tiene un aviso.
5. El paciente cancela otra cita pendiente.
6. Con la fase 3 apagada: `/psicologia` no muestra psicólogos ni citas (PhaseGate), Profesionales sin sección de psicólogos.
{E2E}""", 'la cadena corre la e2e completa y las revisiones RA1 ‖ RA2.')

XA6 = impl('XA6', 'documentación', f"""**Archivos que son tuyos (solo estos):** `FASES.md`, `docs/entrega/**`. NADA más. **No hagas `db reset`**.

## Qué construir
- Fase 3: psicólogos con vitrina abierta y acciones solo con suscripción vigente (cualquier plan pagado); citas: el paciente pide (día, franja, modalidad), la administración confirma la hora o cancela con nota; avisos; «Mis citas».
- Manual corto para la administración: dónde ver y confirmar citas (Aprobaciones).
- Los psicólogos siguen siendo perfiles de demostración (por eso confirma la administración, no el psicólogo).
- NUNCA pongas correos reales.""", 'la cadena corre la e2e completa y las revisiones RA1 ‖ RA2.')

XA7 = impl('XA7', 'arreglos de la revisión', f"""**Archivos que son tuyos:** los que nombren los BLOCKING de `work/out/RA1/report.md` y `work/out/RA2/report.md` (y en la segunda vuelta `work/out/RA3-v1/report.md`). SQL solo en una migración NUEVA `supabase/migrations/20261204000030_arreglos_citas.sql` con su pgTAP `supabase/tests/26_arreglos_citas.sql` (nunca edites la 29).
**Tienes la base local para ti en esta fase:** `npx supabase db reset` y `npx supabase test db` permitidos.
**Lee además:** `work/out/E2E-RA.txt` (y `E2E-RA2.txt` si existe).
Arregla CADA BLOCKING con el cambio mínimo y su prueba. {E2E}
En el reporte, tabla hallazgo → arreglado (archivo:línea) / no reproducido (evidencia).""", 'la cadena corre la e2e completa y la re-revisión RA3.')

RA1 = rev('RA1', 'base y seguridad', 'migración 29 (y 30 si existe):\n- cada RPC con sus ramas y errores; suscripción vigente exigida en el servidor; límite de 2; fechas en Guayaquil;\n- RLS de `psych_appointments` (paciente solo las suyas, admin todas, nadie escribe directo); `anon` sin acceso a nada nuevo (`has_function_privilege`, `has_table_privilege`);\n- `preferred_psychologist` congelado para `update` directo;\n- avisos a admins y al paciente;\n- fase 3 apagada → `FASE_NO_ACTIVA`;\n- repo y mock iguales a la base (argumentos y reglas).\nGates y la e2e completa.', 'E2E-RA.txt')
RA2 = rev('RA2', 'pantallas reales', 'a 360 y 1280 con la base local (fase 3 dentro de una transacción con rollback, o con el candado de `e2e/helpers.ts` dejándola como estaba; si no puedes, revisado en código):\n- visitante en `/psicologia` → candados y destino;\n- paciente sin suscripción → «Suscribirme»;\n- paciente suscrito → Agendar cita, «Tu psicólogo», Mis citas, cancelar;\n- admin → Citas por confirmar, confirmar, cancelar con nota; contador;\n- nutricionista → sin botón;\n- portada animada de Psicología e Inicio siguen bien; sin scroll horizontal ni errores de consola.\nCapturas en `work/out/RA2/`.', 'E2E-RA.txt')
RA3 = rev('RA3', 're-revisión tras los arreglos', 'cada BLOCKING de RA1 y RA2: ¿arreglado de verdad? (mide). Gates y la e2e más reciente (`E2E-RA2.txt`) en verde.', 'E2E-RA2.txt', '`work/out/{RA1,RA2,RA3-v1}/report.md` que existan, ')

for k, v in dict(XA1=XA1, XA2=XA2, XA3=XA3, XA4=XA4, XA5=XA5, XA6=XA6, XA7=XA7, RA1=RA1, RA2=RA2, RA3=RA3).items():
    (OUT / f'{k}.md').write_text(v)
print('ok')
