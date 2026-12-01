# Ronda 18: Profesionales, panel de aprobaciones y fases solo para la dueña (plan)

> Ejecución: `work/ronda18.sh` (espera a que termine `work/ronda17.sh`). Haiku implementa, opus revisa. Cada fase dura como máximo 20 minutos y los agentes trabajan en paralelo. Nunca push, deploy ni nube.

**Diseño:** `docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md` (manda).

## Fases
| Fase | Agentes (paralelo) | Qué |
|---|---|---|
| R1 | **XK1** ‖ **XK2** (haiku) | XK1 `[sql]`: migración `20261201000028_profesionales_aprobaciones_fases.sql` + pgTAP `supabase/tests/24_profesionales_aprobaciones_fases.sql` + seed (`manages_phases` del admin de prueba y la nueva `admin2@activagye.test`). XK2 `[datos]`: tipos, repo supabase, mock y sus Vitest. |
| R2 | **XK3** ‖ **XK4** (haiku) | XK3 `[paciente]`: la pestaña «Profesionales». XK4 `[admin]`: `/admin/aprobaciones`, `FilaSuscripcionPendiente`, `usePendingCount`, Resumen, «Fases» solo con `manages_phases`. |
| R3 | **XK5** ‖ **XK6** (haiku) | XK5 `[e2e]`: `e2e/profesionales.spec.ts` y `e2e/aprobaciones.spec.ts`, más los e2e que nombran «Mi nutricionista». XK6 `[docs]`: `FASES.md`, `docs/entrega/**` (incluye `CUENTAS-DE-PRUEBA.md` con `admin2`). |
| R4 | — | gates + `db reset`/`test db` + e2e completa |
| R5 | **RK1** ‖ **RK2** (opus) | RK1 base y seguridad; RK2 pantallas 360/1280 (paciente, admin dueña, admin sin fases) |
| R6 (si DO NOT SHIP) | **XK7** → e2e → **RK3** | arreglos (hasta 2 vueltas) |

## Interfaces exactas

### SQL (XK1)
- `profiles.manages_phases boolean not null default false`. `authenticated` no puede cambiarla: se usa `revoke update (manages_phases)` más un trigger guardia que la congela si el rol no es `postgres` ni `service_role`. Revisa el trigger que hoy guarda `role`/`nutri_status` en la migración 10 y sigue su patrón.
- `public.manages_phases() returns boolean`: `stable security definer`; con `authenticated` ejecuta.
- `admin_set_settings(...)`: `create or replace` copiada ENTERA de su última versión (búscala con grep), exigiendo `public.manages_phases()`. Si no: `raise exception 'SOLO_DUENA' using errcode = '42501'`.
- `public.change_my_nutritionist(p_nutri uuid) returns void`: como dice el diseño. Errores `SIN_SESION`, `FASE_NO_ACTIVA`, `SIN_SUSCRIPCION`, `NUTRI_NO_DISPONIBLE`, `YA_ES_TU_NUTRI`. Revoke de `public`/`anon` y grant a `authenticated`.
- Si no existe una RPC que liste las solicitudes de nutricionista pendientes para el admin, crea `public.admin_pending_nutritionists() returns json`: arreglo de `{id, full_name, email, created_at}` con `nutri_status = 'pendiente'`, solo para admin (`SOLO_ADMIN`). Si ya existe, úsala y anótalo en tu reporte para XK2.
- La sesión debe poder leer `manages_phases`: revisa cómo el repo lee el perfil (`profiles` select o RPC) y asegúrate de que la columna llegue.
- Seed: `admin@activagye.test` con `manages_phases = true`, y una nueva `admin2@activagye.test` (admin, en `admin_allowlist`, `manages_phases = false`, misma contraseña de prueba que el admin; copia el patrón exacto del bloque del admin).
- pgTAP 24:
  - admin2 no cambia fases (`SOLO_DUENA`) y admin sí;
  - nadie se pone `manages_phases` con `update profiles`;
  - `change_my_nutritionist`: sin suscripción, nutricionista lleno, el mismo, un cambio correcto (una sola aceptada, la anterior finalizada, `nutritionist_id` actualizado);
  - `anon` no ejecuta las RPC nuevas.

### TS (XK2)
- `Profile` y lo que mapee la sesión: `manages_phases?: boolean`, con `false` por defecto al mapear.
- `Repo`:
  - `changeMyNutritionist(nutritionistId: string): Promise<void>`, que llama la rpc `change_my_nutritionist` con `p_nutri`;
  - `adminPendingNutritionists(): Promise<PendingNutritionist[]>`, con `export interface PendingNutritionist { id: string; full_name: string; email: string; created_at: string }`;
  - `adminReviewNutri(id: string, approve: boolean): Promise<void>`: si ya existe un método que llame a `admin_review_nutri`, reutilízalo con su nombre actual y anótalo en el reporte.
- `errors.ts`, textos para:
  - `SOLO_DUENA`: «Solo la dueña puede cambiar las fases.»;
  - `SIN_SUSCRIPCION`: «Necesitas una suscripción activa.»;
  - `YA_ES_TU_NUTRI`: «Ya es tu nutricionista.».
- Mock con el mismo comportamiento que la base: admin mock con `manages_phases` true y una admin2 sin el permiso; el cambio de nutricionista.

### UI paciente (XK3)
- Archivos: `src/pages/panel/MiPanelPage.tsx` (renombre de la pestaña e id `profesionales`, alias `nutricionista`), `src/components/panel/ProfesionalesTab.tsx` (nuevo; dentro usa `MiNutricionistaTab` sin cambiar su comportamiento) y `src/components/panel/CambiarNutricionista.tsx` (nuevo). Reusa `ElegirNutricionista` de `src/components/pagos/`; si necesitas ocultar la opción VITGO o al actual, agrégale props opcionales (`sinVitgo?: boolean; excluir?: string`) sin cambiar su comportamiento por defecto. Reusa `PsicologoCard` y `src/data/psicologos.ts`.

### UI admin (XK4)
- Archivos: `src/pages/admin/AdminAprobacionesPage.tsx` (nuevo, ruta `admin/aprobaciones` en `src/App.tsx`), `src/components/admin/FilaSuscripcionPendiente.tsx` (extraída de `AdminSuscripcionesPage`), `AdminSuscripcionesPage.tsx`, `AdminShell.tsx`, `usePendingCount.ts`, `AdminHomePage.tsx` y `AdminFasesPage.tsx` («No tienes acceso» si falta `manages_phases`), con sus tests.

## Después (solo con OK de la dueña)
1. Migración 28 en la nube.
2. `update profiles set manages_phases = true` SOLO para la cuenta de la dueña (por correo, en la consulta, nunca en el repo), y comprobarlo.
3. Build y deploy.
