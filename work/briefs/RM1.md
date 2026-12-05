# RM1 — REVISOR (opus) — base y seguridad
**Reglas:** solo revisar: nunca edites código, nunca commit, nunca push, nunca la nube. Sigue `work/TOKEN-PROTOCOL.md` (regla 3). **Máximo 15 minutos: informe escrito en los primeros 5 y reescrito tras cada paso.**
**Hallazgos:** `work/out/RM1/report.md`
**Lee:** `docs/superpowers/plans/2026-12-05-ronda22-consultas-solicitudes.md`, `work/out/{XM1,XM2,XM3,XM4,XM5,XM6,XM7,XM8,XM9,XM10,XM11}/report.md` que existan, `work/out/gate-*.txt` y `work/out/E2E-RM.txt` (suite e2e completa ya medida sobre este main: no la repitas). Commits a revisar: los de XM1..XM11 (`git log --oneline -20`, `git log -p`).
**Alcance:** migración 31 (y 32 si existe):
- consultas: suma al aprobar, `SIN_CONSULTAS` (también con aprobación automática y por RPC directa), descuento al pedir, devolución al rechazar y al cancelar (una sola vez), recetas sin límite sin romper la entrega;
- funciones redefinidas: comparar con su versión anterior (`git diff` contra la última definición) que no se perdió ninguna regla;
- `request_nutritionist`: cada error, actualizar la abierta, índice único;
- solicitud dirigida fuera de la bolsa ajena; aceptar solo el dirigido; cupo;
- RLS e hilo: paciente, nutricionista dirigido y admin sí; tercero y otro nutricionista no; admin sigue SIN leer chats de citas; nadie escribe directo; `anon` sin nada nuevo;
- avisos sin duplicar; fase 2 apagada;
- repo y mock iguales a la base.
Gates y la e2e completa.
**NO hagas** `db reset`/`start`/`stop` ni la suite e2e completa. SQL: `docker exec supabase_db_activa-gye psql -U postgres -c "begin; ...; rollback;"` (con `set local role authenticated; set local request.jwt.claims = '{"sub":"<uid>","role":"authenticated"}';`). Navegador: TU preview en `$E2E_PORT` (`npm run -s build && (npx vite preview --port $E2E_PORT --strictPort --host 127.0.0.1 > /dev/null 2>&1 &)`), script Playwright propio en `work/out/RM1/`, capturas a 360 y 1280; mátalo por PID. Cuentas: `docs/entrega/CUENTAS-DE-PRUEBA.md` y `supabase/seed.sql` (`usuario@`, `nutri@`, `psicologo@`, `admin@activagye.test`). No cambies `app_settings` fuera de una transacción con rollback (otro revisor trabaja a la vez); lo que necesite fase 2 encendida y no puedas medir, revísalo en el código y anótalo como «revisado en código».
**Intenta romper:** busca pruebas debilitadas (aserciones quitadas, `.first()` de parche, timeouts inflados, `test.skip` nuevos).
**Veredicto:** `## Verdict: **SHIP**` o `## Verdict: **DO NOT SHIP**` (inglés, exacto). DO NOT SHIP solo por: algo de «Lo que no debe pasar» del plan; mock de Vitest que no reproduce la base real; regresión de lo ya desplegado (registro, Pagos y comprobante sin número, Profesionales, Aprobaciones, citas y chat de la ronda 21, aprobación automática, «Guía de hoy», portadas, animaciones); algo de nutricionistas con la fase 2 apagada o de psicólogos con la fase 3 apagada; botón sin acción; pantalla sin salida; crash; gate rojo; e2e rojo por la app o prueba rota; scroll horizontal a 360 px; prueba debilitada. El e2e intermitente conocido `e2e/fase1.spec.ts:49` (cupos) NO bloquea si al correrlo solo pasa. Luego `BLOCKING` (archivo:línea + cómo reproducir + arreglo sugerido, área `[sql]` `[datos]` `[planes]` `[paciente]` `[chat]` `[nutri-admin]` `[e2e]` `[docs]` `[docs]`) / `non-blocking` / `no revisado`.
**Última línea:** `NEXT: el orquestador lee RM1.`
