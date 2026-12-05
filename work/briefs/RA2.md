# RA2 — REVISOR (opus) — pantallas reales
**Reglas:** solo revisar: nunca edites código, nunca commit, nunca push, nunca la nube. Sigue `work/TOKEN-PROTOCOL.md` (regla 3). **Máximo 15 minutos: informe escrito en los primeros 5 y reescrito tras cada paso.**
**Hallazgos:** `work/out/RA2/report.md`
**Lee:** `docs/superpowers/plans/2026-12-04-ronda21-psicologos-citas.md`, `work/out/{XA1,XA2,XA3,XA4,XA5,XA6,XA7}/report.md` que existan, `work/out/gate-*.txt` y `work/out/E2E-RA.txt` (suite e2e completa ya medida sobre este main: no la repitas). Commits a revisar: los de XA1..XA7 (`git log --oneline -20`, `git log -p`).
**Alcance:** a 360 y 1280 con la base local (fase 3 dentro de una transacción con rollback, o con el candado de `e2e/helpers.ts` dejándola como estaba; si no puedes, revisado en código):
- visitante en `/psicologia` → candados y destino;
- paciente sin suscripción → «Suscribirme»;
- paciente suscrito → Agendar cita, «Tu psicólogo», Mis citas, cancelar;
- admin → Citas por confirmar, confirmar, cancelar con nota; contador;
- nutricionista → sin botón;
- portada animada de Psicología e Inicio siguen bien; sin scroll horizontal ni errores de consola.
Capturas en `work/out/RA2/`.
**NO hagas** `db reset`/`start`/`stop` ni la suite e2e completa. SQL: `docker exec supabase_db_activa-gye psql -U postgres -c "begin; ...; rollback;"` (con `set local role authenticated; set local request.jwt.claims = '{"sub":"<uid>","role":"authenticated"}';`). Navegador: TU preview en `$E2E_PORT` (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`), script Playwright propio en `work/out/RA2/`, capturas a 360 y 1280; mátalo por PID. Cuentas: `docs/entrega/CUENTAS-DE-PRUEBA.md`. No cambies `app_settings` fuera de una transacción con rollback (otro revisor trabaja a la vez); lo que necesite fase 2 encendida y no puedas medir, revísalo en el código y anótalo como «revisado en código».
**Intenta romper:** busca pruebas debilitadas (aserciones quitadas, `.first()` de parche, timeouts inflados, `test.skip` nuevos).
**Veredicto:** `## Verdict: **SHIP**` o `## Verdict: **DO NOT SHIP**` (inglés, exacto). DO NOT SHIP solo por: algo de «Lo que no debe pasar» del plan; agendar o elegir psicólogo sin suscripción vigente (UI o RPC directa); citas ajenas visibles o cancelables; `anon` con acceso; `preferred_psychologist` cambiable sin la RPC; algo de psicólogos/citas con la fase 3 apagada; mock de Vitest que no reproduce la base real; regresión de Pagos, «Suscribirme», Profesionales, Aprobaciones, «Guía de hoy», portadas o animaciones de las rondas 19–20; botón sin acción; pantalla sin salida; crash; gate rojo; e2e rojo por la app o prueba rota; scroll horizontal a 360 px; prueba debilitada. El e2e intermitente conocido `e2e/fase1.spec.ts:49` (cupos) NO bloquea si al correrlo solo pasa. Luego `BLOCKING` (archivo:línea + cómo reproducir + arreglo sugerido, área `[sql]` `[datos]` `[paciente]` `[admin]` `[e2e]` `[docs]`) / `non-blocking` / `no revisado`.
**Última línea:** `NEXT: el orquestador lee RA2.`
