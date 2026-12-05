# Ronda 21 — Psicólogos con cuenta, citas que aprueba el profesional y chat por cita (diseño + plan)

> Ejecución: `work/ronda21.sh`. Haiku implementa, opus revisa, ≤ 20 min por fase, agentes en paralelo, worktrees `activa-gye-wt/<id>`. Nunca push, deploy ni nube.

## Pedido de la dueña (04/12/2026)
1. «Falta bloquear a los psicólogos y poner el botón por medio de suscripción para que pueda hacer la elección preferida, y asimismo agendar citas.»
2. «La solicitud la hace el paciente aparte, y el profesional puede verla y aprobarla con una respuesta, y que se pueda ver en formato de chat.»

**Decisiones de la dueña:**
- **Bloqueo:**
  - la vitrina de psicólogos queda abierta;
  - agendar y elegir quedan bloqueados sin suscripción;
  - **cualquier plan pagado** (Básico o Avanzado) con la suscripción activa y vigente desbloquea.
- **Psicólogos con cuenta propia:**
  - se registran como el nutricionista («Soy psicólogo»);
  - la administración los aprueba;
  - tienen su panel.
- **Citas con el psicólogo y con el nutricionista:**
  - el paciente pide la cita;
  - **el profesional la aprueba (con la hora) o la rechaza, siempre con una respuesta**.
- **Chat por cita:** cada cita tiene su hilo.
  - la solicitud es el primer mensaje;
  - la respuesta del profesional aparece como mensaje;
  - después pueden seguir escribiéndose;
  - el hilo se actualiza al abrirlo, al volver a la pestaña o con «Actualizar»;
  - cada mensaje nuevo llega como aviso a la campanita.

- **Aprobación automática (pedido de la dueña, «simular una aprobación automática; no es tiempo real ni bot con IA»):**
  - el profesional puede activar en su panel la sección **«Aprobación automática»**;
  - con ella activa, cada solicitud nueva queda **aprobada al instante**, sin esperar a nadie;
  - la hora es el día preferido a las 9:00 en la mañana o a las 15:00 en la tarde, en Guayaquil;
  - su **respuesta predefinida** queda en el chat como mensaje suyo, con la etiqueta «Respuesta automática»;
  - es una regla fija en la base de datos: no hay IA, ni bot, ni tiempo real.

**Privacidad:** el chat lo ven solo el paciente y el profesional de esa cita. La administración no lee los chats, porque es atención de salud.

**Fases:**
- todo lo de psicólogos (registro, vitrina, citas y chat con psicólogo) es de la **fase 3**;
- las citas con el nutricionista son de la **fase 2**;
- con una fase apagada, lo suyo no se ve.

## 1. Rol «psicologo» y registro
- **`profiles.role`** acepta `'psicologo'`; hay que actualizar el `check` si existe.
- **`requested_role`** acepta `'psicologo'`. Se reutiliza `nutri_status` como estado de la solicitud de profesional (`pendiente`/`aprobado`/`rechazado`) y se documenta en un comentario SQL.
- **Registro (`RegistroPage`):**
  - tercera opción **«Soy psicólogo»**, que aparece solo con la fase 3 encendida;
  - el texto de la opción dice «Quiero acompañar a pacientes. Revisamos tu cuenta antes de activarla.»;
  - lleva los campos **Especialidad** (obligatorio, de 3 a 80) y **Años de experiencia** (de 0 a 60);
  - `?tipo=psicologo` abre esa opción.
- **El trigger de alta** acepta `account_type = 'psicologo'` (solo con `phase_on(3)`; si no, error) y guarda la especialidad y los años desde `raw_user_meta_data`.
- **Columnas nuevas en `profiles`:**
  - `specialty text check (char_length <= 80)`;
  - `years_experience int check (0..60)`;
  - `bio text check (char_length <= 300)`.

  El profesional las edita en Perfil → Editar. Solo aparecen si el rol es psicólogo, o nutricionista para la bio.
- **`admin_review_nutri(target, approve)`** pasa a poner `role = requested_role` (`nutricionista` o `psicologo`) al aprobar. Tiene que conservar su firma.
- **Admin → Aprobaciones:**
  - la sección «Nutricionistas por aprobar» pasa a llamarse **«Profesionales por aprobar»**;
  - muestra el rol pedido («Nutricionista» o «Psicólogo») y la especialidad;
  - los botones y el contador no cambian.
- **Un psicólogo aprobado** entra a su panel **`/psico`**.
  - El menú muestra «Mis citas» y «Mi perfil».
  - No tiene acceso a nada del nutricionista ni de admin: `role in ('nutricionista','admin')` no lo incluye, y ninguna RLS existente se abre para él.

## 2. Vitrina y bloqueo (`/psicologia` y Mi panel → Profesionales)
- **`list_psychologists()`** es pública y también la puede llamar `anon`, porque la vitrina está abierta. Solo funciona con la fase 3; si no, devuelve una lista vacía.
  - Devuelve los psicólogos **aprobados**: `id`, `full_name`, `avatar_url`, `specialty`, `years_experience`, `bio` y `appointments_done` (citas aprobadas que ya pasaron).
  - No devuelve el correo ni ningún dato privado.
- **Si no hay ningún psicólogo aprobado:**
  - se muestran los 6 perfiles de demostración de hoy (`src/data/psicologos.ts`), con la etiqueta «Perfiles de demostración»;
  - el botón dice **«Pronto disponible»** y está deshabilitado;
  - nunca se puede agendar con un perfil de demostración.
- **Tarjeta de un psicólogo real** (`PsicologoCard`). Ya **no tiene WhatsApp**.

| Quién | Botón | Lleva a |
|---|---|---|
| Sin sesión | candado + «Suscríbete para agendar» | `/registro?tipo=paciente` |
| Paciente sin suscripción vigente | candado + «Suscribirme» | `/mi-panel?tab=pagos` |
| Paciente con suscripción vigente | «Agendar cita» | diálogo `AgendarCita` |
| Nutricionista, psicólogo o admin | «Disponible para pacientes suscritos», sin botón | — |

- **«Tu psicólogo»:** la etiqueta aparece en la tarjeta del psicólogo preferido, que es el de la última cita que el paciente pidió (`profiles.preferred_psychologist uuid`).
- **Franja arriba de la lista:**
  - sin suscripción: «Elige tu psicólogo y agenda citas con tu suscripción», con el botón de la tabla;
  - con suscripción: «Ver mis citas» → `/mi-panel?tab=profesionales`.
- **`PlanesYPago`:** con la fase 3 encendida, cada plan pagado muestra una línea más: «Psicólogos: elige y agenda citas».

## 3. Pedir una cita (paciente)
- El componente `AgendarCita({ profesional, tipo: 'psicologia' | 'nutricion', onDone })` es un diálogo de la app, con el foco dentro y Escape para cerrar. Tiene:
  - **Día preferido**: desde mañana hasta 60 días, en hora de Guayaquil;
  - **Franja**: «Mañana (8:00–12:00)» o «Tarde (14:00–18:00)»;
  - **Modalidad**: «En línea» o «Presencial»;
  - **Mensaje**: obligatorio, de 3 a 1000 caracteres, por ejemplo «Cuéntale brevemente el motivo»;
  - botón «Enviar solicitud».
- Al enviar, el paciente va a **`/citas/:id`** (el chat), donde su solicitud ya es el primer mensaje.
- **Con el psicólogo:** desde la tarjeta («Agendar cita»).
- **Con el nutricionista:**
  - en Mi panel → Profesionales → «Tu nutricionista» hay un botón **«Agendar cita con tu nutricionista»**;
  - solo aparece con la fase 2, con la suscripción vigente y con un nutricionista asignado (`care_requests` aceptada);
  - sin suscripción se ve la franja de «Suscríbete…» de hoy.
- **«Mis citas»:** está en Mi panel → Profesionales, debajo de las dos secciones, y mezcla las citas con el nutricionista y con el psicólogo según la fase. Cada fila muestra:
  - el profesional y su tipo;
  - la fecha (preferida o la hora aprobada);
  - el estado: «Pendiente», «Aprobada · <día y hora>», «Rechazada» o «Cancelada»;
  - el número de mensajes nuevos, si es fácil de calcular (si no, se omite);
  - el enlace «Abrir chat».

  Si no hay citas: «Aún no tienes citas.»

## 4. La cita y su chat (`/citas/:id`, la misma página para el paciente y el profesional)
- Solo pueden entrar **el paciente y el profesional de la cita**. Cualquier otra persona ve «No tienes acceso» con salida.
- **Encabezado de la cita:**
  - el otro participante, con su foto o inicial y su nombre;
  - el tipo (Psicología o Nutrición);
  - el día preferido y la franja, o la hora aprobada;
  - la modalidad;
  - el estado.
- **El profesional, con la cita pendiente,** ve un panel arriba:
  - **«Aprobar»**: pide la fecha y la hora, que traen por defecto el día preferido a las 9:00 en la mañana o a las 15:00 en la tarde, y un mensaje obligatorio, por ejemplo con el enlace o la dirección;
  - **«Rechazar»**: pide un mensaje obligatorio;
  - el mensaje queda en el chat y el paciente recibe un aviso.
- **Cancelar:**
  - el paciente o el profesional pueden cancelar una cita pendiente, o una aprobada que todavía no pasó;
  - se usa `ConfirmDialog` con un mensaje obligatorio, que también queda en el chat.
- **Chat:**
  - burbujas: las propias a la derecha (azul) y las del otro a la izquierda (blanco), con hora;
  - las respuestas de aprobar, rechazar o cancelar aparecen como mensaje con una etiqueta de evento («Cita aprobada para el …», «Cita rechazada», «Cita cancelada»);
  - abajo, un campo de texto (de 1 a 1000) y el botón «Enviar»;
  - se puede escribir mientras la cita está **pendiente o aprobada**;
  - si está rechazada o cancelada, se ve «Esta conversación está cerrada»;
  - se actualiza al abrir la página, al volver a la pestaña (`visibilitychange`) y con el botón «Actualizar»;
  - baja al último mensaje al cargar;
  - funciona bien a 360 px.
- **Avisos** (`notify`): kind `cita`, con un enlace a `/citas/:id`.
  - Avisan: la solicitud nueva (al profesional), aprobar o rechazar (al paciente), cada mensaje (al otro participante) y cancelar (al otro).
  - Si ya hay un aviso sin leer de la misma cita, no se crea otro: se actualiza el que hay, para no llenar la campanita.

## 5. Paneles del profesional
- **Psicólogo (`/psico`):**
  - «Solicitudes» (pendientes) y «Próximas citas» (aprobadas que no pasaron), con «Abrir chat»;
  - «Historial» (el resto);
  - los vacíos con su texto;
  - entra por el menú.
- **Nutricionista:** una ruta nueva **`/nutri/citas`** con las mismas tres listas, y un enlace en su menú y en su Tablero («Citas»).
- **Contador:** las solicitudes pendientes se muestran como número en el enlace del menú «Citas» o «Mis citas».

## 5b. Aprobación automática (panel del profesional: `/psico` y `/nutri/citas`)
- Sección **«Aprobación automática»**, con:
  - el interruptor «Aprobar automáticamente las solicitudes nuevas»;
  - el campo **«Respuesta automática»**, de 3 a 500 caracteres, que por defecto dice: «¡Hola! Tu cita quedó confirmada para el día que elegiste. Si necesitas cambiarla, escríbeme por aquí.»;
  - el botón «Guardar»;
  - el texto de ayuda: «Las solicitudes nuevas se aprueban al instante con este mensaje. Puedes desactivarlo cuando quieras.»
- Solo afecta a las solicitudes **nuevas**. Las pendientes se responden a mano.
- El paciente ve la cita «Aprobada» desde el principio y, en el chat, la respuesta con la etiqueta **«Respuesta automática»**.
- Si el día preferido a esa hora ya pasó cuando se pide la cita, lo que no puede pasar porque la fecha es desde mañana, se aplica la regla normal.

## 6. Base de datos — migración `20261204000029_psicologos_citas.sql` + pgTAP `25_psicologos_citas.sql`
- Rol y registro como en la sección 1.
- `profiles.preferred_psychologist uuid null references profiles(id) on delete set null`.
- Columnas `specialty`, `years_experience` y `bio`:
  - el propio profesional las edita con la RPC existente de editar perfil (si la hay; si no, una nueva `update_my_professional_info`);
  - `preferred_psychologist` está **congelada** para el `update` directo (patrón de `manages_phases`).
- **Aprobación automática:** columnas `profiles.auto_approve boolean not null default false` y `profiles.auto_reply text null check (char_length(auto_reply) between 3 and 500)`.
  - Las dos están congeladas para el `update` directo.
  - Se cambian con la RPC **`set_my_auto_approval(p_on boolean, p_reply text) returns void`**:
    - solo `role in ('psicologo','nutricionista')`;
    - con `p_on = true`, `p_reply` debe tener de 3 a 500 caracteres. Si no: `CITA_MENSAJE`.
  - **`my_auto_approval() returns json`** devuelve `{on, reply}`.
- **`public.appointments`**, con estas columnas:
  - `id uuid pk default gen_random_uuid()`;
  - `patient_id uuid not null references profiles(id) on delete cascade`;
  - `professional_id uuid not null references profiles(id) on delete cascade`;
  - `kind text not null check (kind in ('psicologia','nutricion'))`;
  - `preferred_date date not null`;
  - `slot text not null check (slot in ('manana','tarde'))`;
  - `mode text not null check (mode in ('online','presencial'))`;
  - `status text not null default 'pendiente' check (status in ('pendiente','aprobada','rechazada','cancelada'))`;
  - `scheduled_at timestamptz null`;
  - `cancelled_by uuid null`;
  - `created_at timestamptz not null default now()`;
  - `updated_at timestamptz not null default now()`.

  RLS: `select` solo para `patient_id = auth.uid() or professional_id = auth.uid()`. Nadie escribe directo.
- **`public.appointment_messages`**, con estas columnas:
  - `id uuid pk default gen_random_uuid()`;
  - `appointment_id uuid not null references appointments(id) on delete cascade`;
  - `sender_id uuid not null references profiles(id)`;
  - `body text not null check (char_length(body) between 1 and 1000)`;
  - `event text null check (event in ('solicitud','aprobada','rechazada','cancelada'))`;
  - `is_auto boolean not null default false` (es `true` en la respuesta de la aprobación automática);
  - `created_at timestamptz not null default now()`.

  RLS: `select` solo para los participantes de la cita. Nadie escribe directo.
- **RPC** (todas `security definer`, `set search_path = public`, sin acceso para `anon` salvo `list_psychologists`; errores con `P0001`):
  - **`list_psychologists() returns json`**: la de la sección 2.
  - **`request_appointment(p_professional uuid, p_kind text, p_date date, p_slot text, p_mode text, p_message text) returns public.appointments`**
    - Requiere sesión y `role = 'usuario'`. Si no: `NO_PERMITIDO`.
    - Requiere una suscripción `activa` con `current_period_end > now()`. Si no: `SIN_SUSCRIPCION`.
    - Si `p_kind = 'psicologia'`:
      - requiere `phase_on(3)`;
      - el profesional debe tener `role = 'psicologo'`. Si no: `PROFESIONAL_NO_VALIDO`.
    - Si `p_kind = 'nutricion'`:
      - requiere `phase_on(2)`;
      - el profesional debe ser el nutricionista de su `care_requests` aceptada. Si no: `PROFESIONAL_NO_VALIDO`.
    - Si la fase no está encendida: `FASE_NO_ACTIVA`.
    - La fecha debe estar entre mañana y 60 días, en `America/Guayaquil`. Si no: `CITA_FECHA`.
    - Como máximo 2 citas `pendiente` por paciente y profesional. Si no: `CITA_LIMITE`.
    - El mensaje tiene de 3 a 1000 caracteres. Si no: `CITA_MENSAJE`.
    - Efectos:
      - inserta la cita;
      - inserta su primer mensaje con `event 'solicitud'`;
      - si es de psicología, actualiza `preferred_psychologist`;
      - **si el profesional tiene `auto_approve`:**
        - la cita queda `aprobada`, con `scheduled_at` el día preferido a las 09:00 o a las 15:00 en `America/Guayaquil`;
        - se inserta el mensaje del profesional con `auto_reply`, `event 'aprobada'` e `is_auto true`;
        - se avisa al paciente («Tu cita fue aprobada») y al profesional («Cita aprobada automáticamente»);
      - si no tiene `auto_approve`, avisa al profesional de la solicitud nueva.
  - **`list_my_appointments() returns json`**
    - Devuelve las citas en las que participo, con `other_name`, `other_avatar_url`, `my_role` (`'paciente'` o `'profesional'`), `last_message_at` y `unread` (si es fácil de calcular; si no, 0).
    - Van primero las pendientes, después las próximas aprobadas y después el resto.
  - **`get_appointment(p_id uuid) returns json`**: la cita con el otro participante. Solo para participantes; si no: `NO_PERMITIDO`.
  - **`list_appointment_messages(p_id uuid) returns setof public.appointment_messages`**: solo participantes, en orden por `created_at`.
  - **`send_appointment_message(p_id uuid, p_body text) returns public.appointment_messages`**
    - Solo participantes, solo con la cita `pendiente` o `aprobada`. Si no: `NO_PERMITIDO` o `CHAT_CERRADO`.
    - El cuerpo tiene de 1 a 1000 caracteres. Si no: `CITA_MENSAJE`.
    - Avisa al otro participante, con la regla de no duplicar avisos sin leer.
  - **`respond_appointment(p_id uuid, p_approve boolean, p_message text, p_at timestamptz default null) returns void`**
    - Solo el profesional de la cita, y solo si está `pendiente`. Si no: `NO_PERMITIDO` o `ESTADO_INVALIDO`.
    - Para aprobar, `p_at > now()`. Si no: `CITA_FECHA`.
    - El mensaje tiene de 3 a 1000 caracteres.
    - Pone `aprobada` con `scheduled_at`, o `rechazada`.
    - Agrega un mensaje con `event`, cuyo cuerpo es el mensaje del profesional, y avisa al paciente.
  - **`cancel_appointment(p_id uuid, p_message text) returns void`**
    - Solo participantes; la cita debe estar `pendiente`, o `aprobada` con `scheduled_at > now()`.
    - Pone `cancelada` con `cancelled_by`.
    - Agrega un mensaje con `event 'cancelada'` y avisa al otro.
  - **`pending_appointments_count() returns int`**: las pendientes donde soy el profesional.
  - `admin_pending_nutritionists()` o su equivalente devuelve también a los psicólogos pendientes, con `requested_role` y `specialty`. Si cambia la forma, se hace drop + create y se anota.
  - La sesión, `my_profile` o lo que use el front, trae `specialty`, `years_experience`, `bio` y `preferred_psychologist`.
- **Pruebas pgTAP:**
  - cada error;
  - el alta de un psicólogo (con la fase 3 y sin ella);
  - la aprobación por admin, que pone `role = 'psicologo'`;
  - las RLS: un tercero no ve la cita ni los mensajes, y `anon` no tiene acceso a nada salvo `list_psychologists`;
  - nadie se pone `preferred_psychologist` ni `role` por un `update` directo;
  - un psicólogo no pasa las funciones de staff del nutricionista;
  - el chat cerrado;
  - los avisos sin duplicados;
  - la cita con el nutricionista solo con el nutricionista asignado;
  - la aprobación automática: la cita queda aprobada con la hora correcta en Guayaquil, el mensaje lleva `is_auto` y nadie se pone `auto_approve` por un `update` directo.

## 7. TS — `src/data/types.ts` y el repo (supabase + mock + errores)
```ts
// Role: + 'psicologo'; AccountType: + 'psicologo'
export type CitaTipo = 'psicologia' | 'nutricion';
export type CitaFranja = 'manana' | 'tarde';
export type CitaModo = 'online' | 'presencial';
export type CitaEstado = 'pendiente' | 'aprobada' | 'rechazada' | 'cancelada';
export interface Psychologist { id: string; full_name: string; avatar_url: string | null; specialty: string | null; years_experience: number | null; bio: string | null; appointments_done: number }
export interface Appointment { id: string; patient_id: string; professional_id: string; kind: CitaTipo; preferred_date: string; slot: CitaFranja; mode: CitaModo; status: CitaEstado; scheduled_at: string | null; cancelled_by: string | null; created_at: string; updated_at: string }
export interface AppointmentSummary extends Appointment { other_name: string; other_avatar_url: string | null; my_role: 'paciente' | 'profesional'; last_message_at: string | null; unread: number }
export interface AppointmentMessage { id: string; appointment_id: string; sender_id: string; body: string; event: 'solicitud' | 'aprobada' | 'rechazada' | 'cancelada' | null; is_auto: boolean; created_at: string }
export interface AutoApproval { on: boolean; reply: string | null }
// Profile: + specialty, years_experience, bio, preferred_psychologist
// Repo:
listPsychologists(): Promise<Psychologist[]>;
requestAppointment(input: { professionalId: string; kind: CitaTipo; date: string; slot: CitaFranja; mode: CitaModo; message: string }): Promise<Appointment>;
listMyAppointments(): Promise<AppointmentSummary[]>;
getAppointment(id: string): Promise<AppointmentSummary>;
listAppointmentMessages(id: string): Promise<AppointmentMessage[]>;
sendAppointmentMessage(id: string, body: string): Promise<AppointmentMessage>;
respondAppointment(id: string, approve: boolean, message: string, at?: string | null): Promise<void>;
cancelAppointment(id: string, message: string): Promise<void>;
pendingAppointmentsCount(): Promise<number>;
getMyAutoApproval(): Promise<AutoApproval>;
setMyAutoApproval(on: boolean, reply: string | null): Promise<void>;
// registro: signUp acepta account_type 'psicologo' + specialty + years_experience en metadata
// perfil: actualizar specialty / years_experience / bio
```
- El mock aplica las MISMAS reglas e incluye un psicólogo aprobado de prueba.
- `errors.ts` lleva el texto de cada código nuevo.
- **Seed local:**
  - `psicologo@activagye.test`, aprobado, con especialidad;
  - la contraseña sigue el patrón del seed (`ActivaPsico2026!`), y se documenta en `docs/entrega/CUENTAS-DE-PRUEBA.md`.

## Fases
| Fase | Agentes (paralelo) | Qué |
|---|---|---|
| R1 | **XA1** ‖ **XA2** (haiku) | XA1 `[sql]`: migración 29 + pgTAP 25 + seed del psicólogo. XA2 `[datos]`: tipos, repo supabase y mock, errores, registro y perfil en el repo, y sus Vitest |
| R2 | **XA3** ‖ **XA4** ‖ **XA5** (haiku) | XA3 `[paciente]`: vitrina y tarjeta (estados, demostración, «Tu psicólogo»), `AgendarCita`, «Mis citas», cita con el nutricionista en Profesionales, línea en `PlanesYPago`. XA4 `[chat]`: `/citas/:id` (encabezado, aprobar, rechazar, cancelar, chat con la etiqueta «Respuesta automática»), `/psico` y `/nutri/citas` con la sección «Aprobación automática», menú y contador, rutas en `App.tsx`. XA5 `[registro]`: «Soy psicólogo» en Registro, campos en Perfil → Editar, Aprobaciones con «Profesionales por aprobar» |
| R3 | **XA6** ‖ **XA7** (haiku) | XA6 `[e2e]`: `e2e/citas-chat.spec.ts`. XA7 `[docs]`: `FASES.md`, `docs/entrega/*` |
| R4 | — | gates + `db reset`/`test db` + e2e completa sobre main |
| R5 | **RA1** ‖ **RA2** (opus) | RA1 base y seguridad. RA2 pantallas a 360/1280: visitante, paciente sin y con plan, psicólogo, nutricionista y admin; el chat de ida y vuelta |
| R6 (si DO NOT SHIP) | **XA8** → e2e → **RA3** | arreglos y re-revisión (hasta 2 vueltas) |

**Rutas fijas** (las usan XA3, XA4 y XA5): `/citas/:id`, `/psico`, `/nutri/citas`, `/registro?tipo=psicologo`.

## e2e (XA6)
1. Con la fase 3, un visitante ve los candados; el psicólogo de prueba aparece en la vitrina (ya no salen los de demostración) y no hay `wa.me`.
2. Un paciente sin plan ve «Suscribirme».
3. Un paciente suscrito:
   - pide una cita al psicólogo y llega al chat con su mensaje;
   - el psicólogo entra a `/psico`, ve la solicitud y la aprueba con hora y mensaje;
   - el paciente ve «Aprobada» y el mensaje, responde, y el psicólogo ve la respuesta;
   - los dos tienen avisos.
3b. **Aprobación automática:** el psicólogo la activa con su respuesta. El paciente pide otra cita, la ve «Aprobada» al instante y lee la respuesta con la etiqueta «Respuesta automática». El psicólogo la desactiva al final.
4. Una cita con el nutricionista asignado: el nutricionista la rechaza con un mensaje, y el chat queda cerrado.
5. Otro paciente abre `/citas/:id` de una cita ajena y ve «No tienes acceso».
6. Un registro nuevo «Soy psicólogo» queda pendiente, y la admin lo aprueba en Aprobaciones.
7. Con la fase 3 apagada no hay psicólogos ni la opción «Soy psicólogo».

Cada paso deja las fases como estaban, usando el candado de los helpers.

## Lo que no debe pasar
- Agendar sin una suscripción vigente, tampoco llamando la RPC directo.
- Agendar con un perfil de demostración.
- Una cita con un nutricionista que no es el asignado.
- Un tercero, o la admin, que lee una cita o su chat.
- `anon` con acceso a citas o mensajes.
- Que alguien se ponga `role`, `preferred_psychologist` o `nutri_status` sin la RPC.
- Un psicólogo con permisos de nutricionista o de admin.
- Escribir en un chat cerrado.
- Avisos duplicados sin control.
- Algo de psicólogos visible con la fase 3 apagada, o citas con el nutricionista con la fase 2 apagada.
- Botones sin acción o pantallas sin salida.
- Scroll horizontal a 360 px.
- Que se rompa el registro de paciente o de nutricionista, Pagos, «Suscribirme», Profesionales, Aprobaciones, las portadas o las animaciones.

## Después de la cadena (solo con el OK de la dueña)
1. Aplicar la migración 29 en la nube.
2. Comprobar con `--read-only` las tablas, las RPC, los grants y que `anon` solo tiene `list_psychologists`.
3. Build con `.env.nube`, `wrangler deploy`, `git push`.
4. Para que haya psicólogos reales, alguien se registra como psicólogo y la dueña lo aprueba.
