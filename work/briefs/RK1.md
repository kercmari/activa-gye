# RK1 — REVISOR (opus) — base y seguridad
**Reglas:** solo revisar: nunca edites código, nunca commit, nunca push, nunca la nube. Sigue `work/TOKEN-PROTOCOL.md` (regla 3). **Máximo 15 minutos: informe escrito en los primeros 5 y reescrito tras cada paso.**
**Hallazgos:** `work/out/RK1/report.md`
**Lee:** `docs/superpowers/plans/2026-12-01-ronda18-profesionales-aprobaciones-fases.md`, `work/out/{XK1,XK2,XK3,XK4,XK5,XK6,XK7}/report.md` que existan, `work/out/gate-*.txt` y `work/out/E2E-RK.txt` (suite e2e completa ya medida sobre este main: no la repitas). Commits a revisar: los de XK1..XK7 (`git log --oneline -20`, `git log -p`).
**Alcance:** migración 28 (y 29 si existe):
- `manages_phases`: nadie se lo pone (`update` directo, RPC de perfil, `adminSetRole`); admin2 recibe `SOLO_DUENA` llamando `admin_set_settings` directo;
- `change_my_nutritionist`: todas las ramas, el candado, una sola aceptada, la anterior finalizada y los avisos;
- la RPC de nutricionistas pendientes, solo para admin;
- los grants (anon sin acceso);
- el seed: admin2 entra y es admin;
- repo y mock iguales a la base.
Gates y la e2e completa.
**NO hagas** `db reset`/`start`/`stop` ni la suite e2e completa. SQL: `docker exec supabase_db_activa-gye psql -U postgres -c "begin; ...; rollback;"` (con `set local role authenticated; set local request.jwt.claims = '{"sub":"<uid>","role":"authenticated"}';`). Navegador: TU preview en `$E2E_PORT` (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`), script Playwright propio en `work/out/RK1/`, capturas a 360 y 1280; mátalo por PID. Cuentas: `docs/entrega/CUENTAS-DE-PRUEBA.md`. No cambies `app_settings` fuera de una transacción con rollback (otro revisor trabaja a la vez); lo que necesite fase 2 encendida y no puedas medir, revísalo en el código y anótalo como «revisado en código».
**Intenta romper:** busca pruebas debilitadas (aserciones quitadas, `.first()` de parche, timeouts inflados, `test.skip` nuevos).
**Veredicto:** `## Verdict: **SHIP**` o `## Verdict: **DO NOT SHIP**` (inglés, exacto). DO NOT SHIP solo por: algo de «Lo que no debe pasar» del diseño; algo de «Lo que no debe pasar» del diseño; un admin sin `manages_phases` que ve o cambia fases (también llamando la RPC); un usuario que se da `manages_phases`; cambiar de nutricionista sin suscripción o a uno lleno; dos aceptados; mock de Vitest que no reproduce la base real; regresión de Pagos, «Suscribirme», «Guía de hoy» o las rondas 11–17; botón sin acción; pantalla sin salida; crash; gate rojo; e2e rojo por la app o prueba rota; algo de fase 2 visible con la fase apagada; scroll horizontal a 360 px; prueba debilitada. Un e2e intermitente por entorno con evidencia NO bloquea si al correrlo solo pasa. Luego `BLOCKING` (archivo:línea + cómo reproducir + arreglo sugerido, área `[sql]` `[datos]` `[paciente]` `[admin]` `[e2e]` `[docs]`) / `non-blocking` / `no revisado`.
**Última línea:** `NEXT: el orquestador lee RK1.`
