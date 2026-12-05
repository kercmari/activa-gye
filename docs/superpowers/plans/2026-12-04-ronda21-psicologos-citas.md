# Ronda 21 — Psicólogos solo con suscripción y citas que confirma la administración (diseño + plan)

> Ejecución: `work/ronda21.sh`. Haiku implementa, opus revisa, ≤ 20 min por fase, agentes en paralelo, worktrees `activa-gye-wt/<id>`. Nunca push, deploy ni nube.

## Pedido de la dueña (04/12/2026)
«Falta bloquear a los psicólogos y poner el botón por medio de suscripción para que pueda hacer la elección preferida, y asimismo agendar citas.»

Decisiones de la dueña:
- **Bloqueo:**
  - la vitrina de psicólogos queda abierta: perfiles, especialidad y valoración;
  - las acciones quedan bloqueadas: contactar, elegir y agendar.
- **Citas:**
  - el paciente suscrito elige su psicólogo preferido y pide una cita (día, franja y modalidad);
  - **la administración la confirma** (con la hora final) o la cancela;
  - el paciente recibe un aviso y ve «Mis citas».
- **Acceso:** cualquier plan pagado (Básico o Avanzado) con la suscripción activa y vigente.

Todo es de la **fase 3**, como los psicólogos hoy. Con la fase 3 apagada no se ve nada de psicólogos ni de citas, igual que hoy.

## Lo que ve cada persona en una tarjeta de psicólogo (`/psicologia` y Mi panel → Profesionales)
| Quién | Botón de la tarjeta | A dónde lleva |
|---|---|---|
| Sin sesión | candado + **«Suscríbete para agendar»** | `/registro?tipo=paciente` |
| Paciente sin suscripción vigente | candado + **«Suscribirme»** | `/mi-panel?tab=pagos` |
| Paciente con suscripción vigente | **«Agendar cita»** | abre el diálogo `AgendarCita` |
| Nutricionista o admin | texto «Disponible para pacientes suscritos», sin botón | — |

Además:
- **Se quita el botón de WhatsApp** de la tarjeta, porque la cita reemplaza ese contacto.
- **Psicólogo preferido:** la tarjeta lleva la etiqueta «Tu psicólogo».
- **Franja arriba de la lista en `/psicologia`:**
  - sin suscripción: «Elige tu psicólogo y agenda citas con tu suscripción», con el mismo botón de la tabla;
  - con suscripción: «Tus citas» y un enlace a Mi panel → Profesionales.
- En `PlanesYPago`, con la fase 3 encendida, cada plan pagado muestra una línea más: «Psicólogos: elige y agenda citas». Sin la fase 3, esa línea no aparece.

## Diálogo «Agendar cita» (`src/components/psicologia/AgendarCita.tsx`)
- Título: «Agendar cita con <nombre>».
- Campos:
  - **Día preferido**: una fecha desde mañana hasta 60 días, en hora de Guayaquil;
  - **Franja**: «Mañana (8:00–12:00)» o «Tarde (14:00–18:00)»;
  - **Modalidad**: «En línea» o «Presencial»;
  - **Nota opcional**: hasta 300 caracteres.
- Botón «Enviar solicitud». Al enviar, el estado queda en el mismo lugar: «Solicitud enviada · la administración confirmará la hora y te avisará».
- Errores con su texto en `errors.ts`.
- Al pedir la cita, ese psicólogo queda como **preferido**.
- Es accesible: usa el diálogo de la app, con el foco dentro y Escape para cerrar.

## «Mis citas» (Mi panel → Profesionales, sección Psicólogos, solo con la fase 3)
- Lista de las citas con su psicólogo, fecha y franja o la hora confirmada, modalidad y estado. Los estados son «Pendiente», «Confirmada · <día y hora>» y «Cancelada», y se muestra la nota de la administración si la hay.
- «Cancelar» está disponible en las citas pendientes o confirmadas que todavía no han pasado, y pide confirmación con `ConfirmDialog`.
- Si no hay citas: «Aún no tienes citas. Elige un psicólogo y agenda la primera.»

## Administración → Aprobaciones
- Hay una tercera sección, **«Citas por confirmar»**, con las citas pendientes. Cada una muestra:
  - el paciente;
  - el psicólogo;
  - el día preferido y la franja;
  - la modalidad;
  - la nota.
- Acciones:
  - **«Confirmar»**: pide la fecha y la hora final, que trae por defecto el día preferido a las 9:00 en la mañana o a las 15:00 en la tarde, y una nota opcional, por ejemplo el enlace o la dirección;
  - **«Cancelar»**: pide una nota obligatoria.
- `usePendingCount` también cuenta las citas pendientes.
- Cualquier admin lo ve, no solo la dueña.

## Base de datos — migración `20261204000029_psicologos_citas.sql` + pgTAP `25_psicologos_citas.sql`
- **`public.psychologists (id text primary key, full_name text not null, is_demo boolean not null default true)`.** Tiene sembrados los 6 perfiles de demostración, con los mismos `id` y nombres de `src/data/psicologos.ts`. `select` es para todos, y nadie escribe desde la app.
- **`profiles.preferred_psychologist text null references public.psychologists(id)`.** Queda congelada para el `update` directo de `authenticated`, con el mismo patrón que `manages_phases`; solo la cambia la RPC.
- **`public.psych_appointments`**, con estas columnas:
  - `id uuid pk default gen_random_uuid()`;
  - `patient_id uuid not null references profiles(id) on delete cascade`;
  - `psychologist_id text not null references psychologists(id)`;
  - `preferred_date date not null`;
  - `slot text not null check (slot in ('manana','tarde'))`;
  - `mode text not null check (mode in ('online','presencial'))`;
  - `note text check (char_length(note) <= 300)`;
  - `status text not null default 'pendiente' check (status in ('pendiente','confirmada','cancelada'))`;
  - `scheduled_at timestamptz null`;
  - `admin_note text check (char_length(admin_note) <= 300)`;
  - `cancelled_by text null check (cancelled_by in ('paciente','admin'))`;
  - `created_at timestamptz not null default now()`;
  - `updated_at timestamptz not null default now()`.

  RLS:
  - el paciente lee solo las suyas;
  - el admin lee todas;
  - nadie inserta ni actualiza directo; todo pasa por las RPC.
- **RPC** (todas `security definer`, `set search_path = public`, sin acceso para `anon`; los errores con `P0001`):
  - **`request_psych_appointment(p_psych text, p_date date, p_slot text, p_mode text, p_note text default null) returns public.psych_appointments`**
    - Requiere sesión, `role = 'usuario'` (paciente) y `phase_on(3)`. Si no: `FASE_NO_ACTIVA` o `NO_PERMITIDO`.
    - Requiere una suscripción `activa` con `current_period_end > now()`. Si no: `SIN_SUSCRIPCION`.
    - El psicólogo debe existir. Si no: `PSICOLOGO_NO_EXISTE`.
    - La fecha debe estar entre mañana y 60 días, en `America/Guayaquil`. Si no: `CITA_FECHA`.
    - Como máximo 2 citas `pendiente` por paciente. Si no: `CITA_LIMITE`.
    - Pone `profiles.preferred_psychologist = p_psych`.
    - Avisa con `notify` a cada admin: kind `cita_psicologo`, título «Nueva cita por confirmar», enlace `/admin/aprobaciones`.
  - **`list_my_psych_appointments() returns setof public.psych_appointments`**: las del paciente, de la más reciente a la más antigua.
  - **`cancel_my_psych_appointment(p_id uuid) returns void`**
    - Solo el dueño de la cita, en estado `pendiente`, o `confirmada` con `scheduled_at > now()`. Si no: `NO_PERMITIDO` o `ESTADO_INVALIDO`.
    - Pone `cancelada` con `cancelled_by 'paciente'` y avisa a los admins.
  - **`admin_list_psych_appointments(p_status text default 'pendiente') returns json`**
    - Solo admin. Si no: `NO_PERMITIDO`.
    - Devuelve las filas con `patient_name`, `patient_email` y `psychologist_name`.
  - **`admin_confirm_psych_appointment(p_id uuid, p_at timestamptz, p_note text default null) returns void`**
    - Solo admin, solo citas `pendiente`, y `p_at > now()`. Si no: `CITA_FECHA`.
    - Pone `confirmada` y `scheduled_at`.
    - Avisa al paciente: «Tu cita fue confirmada», con el día y la hora en Guayaquil, y el enlace `/mi-panel?tab=profesionales`.
  - **`admin_cancel_psych_appointment(p_id uuid, p_note text) returns void`**
    - Solo admin. La nota tiene de 3 a 300 caracteres. Si no: `CITA_NOTA`.
    - Pone `cancelada` con `cancelled_by 'admin'` y avisa al paciente.
  - `my_profile` / la sesión traen `preferred_psychologist`, si la sesión ya lee `profiles` con `*` o con una lista. Hay que comprobarlo y mapearlo en el repo.
- **Pruebas pgTAP:**
  - cada error;
  - las RLS: un paciente no ve las citas de otro, y `anon` no tiene acceso;
  - nadie se pone `preferred_psychologist` con un `update` directo;
  - el límite de 2 citas;
  - los avisos;
  - con la fase 3 apagada, `FASE_NO_ACTIVA`.

## TS — `src/data/types.ts` y el repo (supabase + mock + errores)
```ts
export type CitaFranja = 'manana' | 'tarde';
export type CitaModo = 'online' | 'presencial';
export type CitaEstado = 'pendiente' | 'confirmada' | 'cancelada';
export interface PsychAppointment { id: string; patient_id: string; psychologist_id: string; preferred_date: string; slot: CitaFranja; mode: CitaModo; note: string | null; status: CitaEstado; scheduled_at: string | null; admin_note: string | null; cancelled_by: 'paciente' | 'admin' | null; created_at: string }
export interface AdminPsychAppointment extends PsychAppointment { patient_name: string; patient_email: string | null; psychologist_name: string }
// Profile: + preferred_psychologist: string | null
// Repo:
requestPsychAppointment(input: { psychologistId: string; date: string; slot: CitaFranja; mode: CitaModo; note?: string | null }): Promise<PsychAppointment>;
listMyPsychAppointments(): Promise<PsychAppointment[]>;
cancelMyPsychAppointment(id: string): Promise<void>;
adminListPsychAppointments(status?: CitaEstado): Promise<AdminPsychAppointment[]>;
adminConfirmPsychAppointment(id: string, at: string, note?: string | null): Promise<void>;
adminCancelPsychAppointment(id: string, note: string): Promise<void>;
```
- El mock implementa todo con las mismas reglas.
- `errors.ts` lleva el texto en español de cada código nuevo.

## Fases
| Fase | Agentes (paralelo) | Qué |
|---|---|---|
| R1 | **XA1** ‖ **XA2** (haiku) | XA1 `[sql]`: migración 29 + pgTAP 25 + seed. XA2 `[datos]`: tipos, repo supabase y mock, errores, y sus Vitest |
| R2 | **XA3** ‖ **XA4** (haiku) | XA3 `[paciente]`: `PsicologoCard` (estados), `AgendarCita`, «Mis citas», franja en `/psicologia`, línea en `PlanesYPago`. XA4 `[admin]`: «Citas por confirmar» en Aprobaciones y `usePendingCount` |
| R3 | **XA5** ‖ **XA6** (haiku) | XA5 `[e2e]`: `e2e/psicologos-citas.spec.ts` (los 4 estados de la tarjeta; pedir, confirmar como admin, ver confirmada, cancelar; fase 3 apagada sin nada). XA6 `[docs]`: `docs/entrega/*` (FASES, CUENTAS-DE-PRUEBA si cambia algo, manual de citas) |
| R4 | — | gates + `db reset`/`test db` + e2e completa sobre main |
| R5 | **RA1** ‖ **RA2** (opus) | RA1 base/seguridad (RLS, RPC, congelado, límites, fase 3). RA2 pantallas 360/1280: visitante, paciente sin plan, paciente con plan, admin; las animaciones de la ronda 19/20 siguen bien |
| R6 (si DO NOT SHIP) | **XA7** → e2e → **RA3** | arreglos y re-revisión (hasta 2 vueltas) |

## Lo que no debe pasar
- Contactar, elegir o agendar un psicólogo sin una suscripción vigente, tampoco llamando la RPC directo.
- Un paciente que ve o cancela las citas de otro.
- `anon` con acceso a las citas.
- Que alguien se ponga `preferred_psychologist` sin la RPC.
- Algo de psicólogos o citas visible con la fase 3 apagada.
- Que un nutricionista o un admin pidan citas como paciente.
- Botones sin acción o pantallas sin salida.
- Scroll horizontal a 360 px.
- Que se rompa Pagos, «Suscribirme», Profesionales, Aprobaciones, las portadas o las animaciones.
- Un número de WhatsApp o un psicólogo presentados como reales: los perfiles siguen con la etiqueta «Perfiles de demostración».

## Después de la cadena (solo con el OK de la dueña)
1. Aplicar la migración 29 en la nube.
2. Comprobar con `--read-only` las tablas, las RPC y que `anon` no tiene acceso.
3. Build con `.env.nube`, `wrangler deploy`, `git push`.
