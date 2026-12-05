# Ronda 22 — Planes por consultas y solicitud de nutricionista con chat (diseño + plan)

> Ejecución: `work/ronda22.sh`. Haiku implementa, opus revisa, ≤ 20 min por fase, varios agentes en paralelo, worktrees `activa-gye-wt/<id>`. Nunca push, deploy ni nube.

## Pedido de la dueña (05/12/2026)
1. «Eso de 5 recetas no se entiende: debe haber un plan de N días de consulta con un profesional de nutrición o psicología, y detallar los beneficios de la plataforma.»
   - **Decisión de la dueña:** los planes cuentan **consultas**:
     - **Plan básico:** 2 consultas al mes;
     - **Plan avanzado:** 4 consultas al mes;
     - la administradora puede cambiar las cantidades en Admin → Planes.
2. «Cuando se desbloquea, el paciente puede solicitar un nutricionista, como con el psicólogo. Elige al nutricionista, y la solicitud lleva un mensaje con lo que quiere lograr o el detalle de su problema. La ven el nutricionista o la administración, y pueden responder. Arriba, en el menú, “Solicitudes”, para ver a todos los profesionales solicitados en formato de chat (no es tiempo real).»

## Decisiones del orquestador (la dueña puede corregirlas)
- **Qué cuenta como consulta:**
  - **una cita** (sección 3 de la ronda 21) con el psicólogo o con el nutricionista, que el paciente elige;
  - se descuenta **al pedirla**;
  - si la cita se rechaza o se cancela, la consulta **se devuelve**.
- **Las recetas ya no se cuentan:** el nutricionista entrega las que haga falta y desaparece «Te quedan X de Y recetas».
- **Al elegir el plan ya no se elige nutricionista.** El flujo pasa de 3 pasos a 2: «Elige tu plan» y «Paga y envía tu comprobante». El nutricionista se pide después, ya con el plan activo, con un mensaje. Las asignaciones que ya existen no cambian.
- **Privacidad:**
  - el hilo de la **solicitud de nutricionista** lo ven el paciente, ese nutricionista y la administración, porque la dueña quiere que la administración pueda responder;
  - los chats de las **citas** siguen siendo privados (ronda 21).
- **Todo lo de nutricionistas es de la fase 2.** Con la fase 2 apagada, no se ve nada de esto.

## 1. Planes por consultas
- **`subscription_plans.consult_quota int null`** (`check >= 0`):
  - Plan básico = 2 y Plan avanzado = 4. Se actualizan por nombre, y solo si `consult_quota` es null, para no pisar lo que haya cambiado la administradora;
  - los `features` de los dos planes pasan a ser:
    - **Básico:**
      - «2 consultas al mes con nutricionista o psicólogo»;
      - «Calendario armado por tu nutricionista»;
      - «Recetas de tu nutricionista»;
      - «Chat con tus profesionales».
    - **Avanzado:** lo mismo, con «4 consultas…», y además «Seguimiento semanal».
- **`patient_subscriptions.consults_left int not null default 0`:**
  - al aprobar una suscripción se suma como hoy se suma `recipes_left`: el saldo vigente anterior más el `consult_quota` del plan nuevo;
  - se redefine la **última versión** de la función que hoy suma `recipes_left` al aprobar (buscar con `grep -n recipes_left supabase/migrations/*.sql`; la más reciente manda).
- **`patient_consult_balance() returns json`:** `{left, quota, period_end}` de la suscripción vigente del usuario, o `null` si no tiene.
- **`request_appointment`** (migración 29) se redefine con todas sus reglas, más:
  - sin `consults_left > 0` en la suscripción vigente → **`SIN_CONSULTAS`** (se revisa después de `SIN_SUSCRIPCION`);
  - al crear la cita, `consults_left - 1`, también con aprobación automática;
  - se guarda `appointments.subscription_id` (columna nueva) para devolver la consulta a esa misma suscripción.
- **`respond_appointment`** (rechazar) y **`cancel_appointment`:** devuelven 1 a `consults_left` de `appointments.subscription_id` si esa suscripción sigue vigente. Aprobar no cambia nada.
- **Recetas:** `deliver_prescription` ya no exige ni descuenta `recipes_left`. Se redefine su última versión con todo lo demás igual. `patient_recipe_balance` se queda, pero la UI deja de usarla.

## 2. Pedir nutricionista con mensaje
- **`list_nutritionists() returns json`** (solo `authenticated`; con la fase 2 apagada devuelve `[]`):
  - devuelve los nutricionistas aprobados: `id`, `full_name`, `avatar_url`, `specialty`, `years_experience`, `bio`, `has_room` (si tiene cupo según `nutri_patient_quota`);
  - no devuelve el correo.
- **`request_nutritionist(p_nutritionist uuid, p_message text) returns uuid`** (el id de la solicitud):
  - **solo** `role = 'usuario'`, con la fase 2 y con una suscripción **vigente**. Si no: `FASE_NO_ACTIVA`, `NO_PERMITIDO`, `SIN_SUSCRIPCION`;
  - `p_message` de 10 a 1000 caracteres; si no, `SOLICITUD_MENSAJE`;
  - `p_nutritionist` tiene que ser un nutricionista aprobado; si no, `PROFESIONAL_NO_VALIDO`. Sin cupo: `NUTRI_SIN_CUPO`;
  - si el paciente ya tiene una `care_requests` **aceptada**: `NUTRI_YA_ASIGNADO`;
  - si ya tiene una **abierta** (de la bolsa o dirigida a otro): se **actualiza esa fila** (`nutritionist_id` = el nuevo y `message`), porque el índice único solo permite una activa; si no, se inserta una `abierta` con `nutritionist_id`;
  - inserta el primer mensaje del hilo (`event 'solicitud'`);
  - avisa al nutricionista y a cada admin.
- **Solicitud dirigida:** una `abierta` con `nutritionist_id` **no** aparece en la bolsa de los demás nutricionistas (`list_open_care_requests`). Solo la ven ese nutricionista y la administración. `accept_care_request` de una dirigida solo la puede hacer ese nutricionista, con las mismas reglas de cupo de hoy. La bolsa sin dirigir sigue igual.
- **`care_request_messages`:**
  - columnas: `id uuid pk`, `care_request_id uuid not null references care_requests on delete cascade`, `sender_id uuid not null references profiles`, `body text not null check (char_length(body) between 1 and 1000)`, `event text null check (event in ('solicitud','aceptada','rechazada','cancelada'))`, `created_at timestamptz default now()`;
  - con RLS. Leen solo los **participantes**: el paciente, el `nutritionist_id` de la solicitud y los admins. Nadie escribe directo.
- **RPC del hilo** (participantes; otros → `NO_PERMITIDO`):
  - **`get_care_thread(p_id uuid) returns json`:** `{id, status, created_at, patient:{id,full_name,avatar_url}, nutritionist:{id,full_name,avatar_url}|null, can_respond bool, can_write bool}`;
  - **`list_care_messages(p_id uuid) returns json`:** en orden, cada uno con `sender_name` y `sender_role`;
  - **`send_care_message(p_id uuid, p_body text)`:** 1..1000. Con la solicitud `finalizada` o `cancelada` → `CHAT_CERRADO`. Avisa a los otros participantes; un admin no se avisa a sí mismo;
  - **`respond_care_request(p_id uuid, p_accept boolean, p_message text)`:** solo el nutricionista dirigido y con la solicitud `abierta`. El mensaje tiene 3..1000 caracteres (`SOLICITUD_MENSAJE`):
    - **aceptar:** hace lo mismo que `accept_care_request` (cupo incluido) y deja el mensaje con `event 'aceptada'`;
    - **rechazar:** `status 'cancelada'` y el mensaje con `event 'rechazada'`. El paciente puede pedir a otro nutricionista.
- **`list_my_threads() returns json`** (paciente) — todo lo que el paciente pidió, de lo más reciente a lo más antiguo:
  - las solicitudes de nutricionista: `{type:'solicitud', id, professional_name, professional_role:'nutricionista', status, last_message, last_at, link:'/solicitudes/<id>'}`;
  - sus citas: `{type:'cita', …, link:'/citas/<id>'}`, solo con su fase encendida.
- **`admin_list_care_requests() returns json`** (solo admin): solicitudes dirigidas con `status in ('abierta','aceptada')`, con el paciente, el nutricionista, el último mensaje y la fecha.
- **Avisos:**
  - kind `solicitud`, con el enlace `/solicitudes/<id>`;
  - si ya hay un aviso sin leer de la misma solicitud, se actualiza ese y no se crea otro (como en la ronda 21).
- **Errores nuevos** (todos `P0001`, salvo `NO_PERMITIDO`, que usa el código de hoy): `SIN_CONSULTAS`, `SOLICITUD_MENSAJE`, `NUTRI_YA_ASIGNADO`, `NUTRI_SIN_CUPO`. Si `NUTRI_SIN_CUPO` ya existe con otro nombre, se usa el que ya existe.
- **Grants:** `anon` no tiene nada de lo nuevo.

**Migración:** `supabase/migrations/20261205000031_consultas_solicitudes.sql`, con su pgTAP en `supabase/tests/27_consultas_solicitudes.sql`.

## 3. Pantallas
- **Planes (`PlanesYPago`):**
  - 2 pasos: «Elige tu plan» y «Paga y envía tu comprobante»;
  - cada plan muestra su lista de **beneficios** (`features`) con check;
  - la semana gratis no cambia.
- **Plan activo** (`PagosTab` y `SuscribirmePage`):
  - «Te quedan X de Y consultas · vence el …», con la barra;
  - debajo, «Incluye:» y la lista de beneficios del plan;
  - nada de recetas.
- **Admin → Planes:** el campo «Consultas al mes» (0..60) reemplaza a «Recetas al mes».
- **`AgendarCita`** (ronda 21):
  - muestra «Te quedan N consultas este mes»;
  - con 0: «Ya usaste las consultas de tu plan este mes.», el botón deshabilitado y el enlace «Ver planes» → `/mi-panel?tab=pagos`;
  - el error `SIN_CONSULTAS` muestra ese mismo texto.
- **Mi panel → Profesionales → «Tu nutricionista»:**
  - **con nutricionista asignado:** queda como hoy;
  - **sin asignar y con suscripción vigente:**
    - va la vitrina «Elige tu nutricionista», con tarjetas (foto o inicial, nombre, especialidad, años, bio) y el botón «Solicitar»;
    - si un nutricionista no tiene cupo, la tarjeta dice «Sin cupo por ahora» y el botón queda deshabilitado;
    - el diálogo `SolicitarNutricionista` pide un **mensaje** de 10 a 1000 caracteres, con la ayuda «Cuéntale qué quieres lograr o el detalle de tu problema.», y el botón «Enviar solicitud»;
    - al enviar, el paciente va a `/solicitudes/<id>`;
  - **con una solicitud abierta:** «Solicitud enviada a <nombre> · Esperando respuesta», con «Abrir chat», y la vitrina sigue debajo con el texto «Puedes cambiar a quién se la envías»;
  - **sin suscripción:** la franja «Suscríbete…» de hoy;
  - **demostración:** si no hay ningún nutricionista aprobado, «Pronto disponible».
- **Menú de arriba «Solicitudes»** (paciente con sesión y la fase 2):
  - lleva a **`/solicitudes`**;
  - muestra un número si tiene avisos `solicitud` o `cita` sin leer.
- **`/solicitudes`:**
  - una lista tipo bandeja con `list_my_threads`: profesional (foto o inicial), tipo («Nutricionista», «Cita con psicólogo», «Cita con nutricionista»), estado, último mensaje y fecha, y el enlace al chat;
  - vacío: «Aún no has solicitado a ningún profesional.», con el enlace «Ver profesionales» → `/mi-panel?tab=profesionales`.
- **`/solicitudes/:id`:**
  - el chat de la solicitud de nutricionista, como el de `/citas/:id`: burbujas propias a la derecha, nombre y rol del otro (el admin sale como «Administración VITGO»), y la etiqueta de evento;
  - se actualiza al abrir, al volver a la pestaña y con «Actualizar». No es tiempo real;
  - el nutricionista dirigido, con la solicitud abierta, ve «Aceptar» y «Rechazar», los dos con un mensaje;
  - cerrada: «Esta conversación está cerrada»;
  - quien no es participante ve «No tienes acceso».
- **Nutricionista → `/nutri/solicitudes`:**
  - arriba, «Solicitudes para ti» (las dirigidas) con el mensaje del paciente y «Abrir chat»;
  - debajo, la bolsa como hoy.
- **Admin → `/admin/solicitudes`** («Solicitudes de nutricionista»):
  - la lista de `admin_list_care_requests` con «Abrir chat», que lleva a `/solicitudes/<id>`, donde la administración responde;
  - el enlace va en el menú de admin y en el inicio de admin, con contador de abiertas;
  - la administración **no** acepta en nombre del nutricionista.

**Rutas ya en main** (esqueletos `return null`): `/solicitudes` → `src/pages/solicitudes/SolicitudesPage.tsx`, `/solicitudes/:id` → `src/pages/solicitudes/SolicitudPage.tsx`, `/admin/solicitudes` → `src/pages/admin/AdminSolicitudesPage.tsx`.

## 4. TS (`src/data/types.ts` + repo supabase + mock + errores)
```ts
export interface ConsultBalance { left: number; quota: number; period_end: string }
export interface NutritionistCard { id: string; full_name: string; avatar_url: string | null; specialty: string | null; years_experience: number | null; bio: string | null; has_room: boolean }
export interface CareThread { id: string; status: 'abierta' | 'aceptada' | 'finalizada' | 'cancelada'; created_at: string; patient: { id: string; full_name: string; avatar_url: string | null }; nutritionist: { id: string; full_name: string; avatar_url: string | null } | null; can_respond: boolean; can_write: boolean }
export interface CareMessage { id: string; care_request_id: string; sender_id: string; sender_name: string; sender_role: 'usuario' | 'nutricionista' | 'admin'; body: string; event: 'solicitud' | 'aceptada' | 'rechazada' | 'cancelada' | null; created_at: string }
export interface MyThread { type: 'solicitud' | 'cita'; id: string; professional_name: string; professional_role: 'nutricionista' | 'psicologo'; status: string; last_message: string | null; last_at: string; link: string }
export interface AdminCareRequestRow { id: string; status: 'abierta' | 'aceptada'; patient_name: string; nutritionist_name: string; last_message: string | null; last_at: string }
```

Repo: `getMyConsultBalance(): Promise<ConsultBalance | null>`, `listNutritionists(): Promise<NutritionistCard[]>`, `requestNutritionist(nutritionistId, message): Promise<string>`, `getCareThread(id): Promise<CareThread>`, `listCareMessages(id): Promise<CareMessage[]>`, `sendCareMessage(id, body): Promise<void>`, `respondCareRequest(id, accept, message): Promise<void>`, `listMyThreads(): Promise<MyThread[]>`, `adminListCareRequests(): Promise<AdminCareRequestRow[]>`. `SubscriptionPlan` gana `consult_quota: number | null`. El mock aplica las mismas reglas que la base.

## Fases
| Fase | Agentes (paralelo) | Qué |
|---|---|---|
| R1 | **XM1** ‖ **XM2** (haiku) | XM1 `[sql]` migración 31 + pgTAP 27 · XM2 `[datos]` tipos, repo, mock, errores |
| R2 | **XM3** ‖ **XM4** ‖ **XM5** ‖ **XM6** (haiku) | XM3 `[planes]` planes, plan activo, Admin → Planes, `AgendarCita` · XM4 `[paciente]` «Tu nutricionista» con vitrina y `SolicitarNutricionista` · XM5 `[chat]` `/solicitudes`, `/solicitudes/:id` y el menú «Solicitudes» · XM6 `[nutri-admin]` `/nutri/solicitudes` y `/admin/solicitudes` con su menú y contador |
| R3 | **XM7** ‖ **XM8** ‖ **XM9** (haiku) | XM7 `[e2e]` planes y consultas, y los e2e viejos que pedían nutricionista al elegir plan o recetas · XM8 `[e2e]` solicitud de nutricionista y chat · XM9 `[docs]` |
| R4 | — | gates + e2e completa sobre main |
| R5 | **RM1** ‖ **RM2** ‖ **RM4** (opus) | RM1 base y seguridad · RM2 pantallas del paciente · RM4 pantallas del nutricionista y de la administración |
| R6 (si DO NOT SHIP) | **XM10** ‖ **XM11** → e2e → **RM3** ‖ **RM5** | arreglos (base / pantallas) y re-revisión (hasta 2 vueltas) |

## e2e
**XM7** (`e2e/consultas.spec.ts`):
1. Los planes muestran sus beneficios y el flujo tiene 2 pasos, sin «Elige tu nutricionista».
2. Un paciente suscrito ve «Te quedan 2 de 2 consultas».
3. Con la fase 3, pide una cita:
   - pasa a «1 de 2»;
   - el psicólogo la rechaza y vuelve a «2 de 2»;
   - con 0 consultas, `AgendarCita` muestra el texto y no deja enviar.
4. Admin → Planes muestra «Consultas al mes».

**XM8** (`e2e/solicitudes.spec.ts`):
1. Un paciente suscrito (fase 2) elige un nutricionista con un mensaje y llega a `/solicitudes/<id>`.
2. El nutricionista ve la solicitud en «Solicitudes para ti» y responde.
3. La administración la ve en `/admin/solicitudes` y responde.
4. El paciente ve las dos respuestas.
5. El nutricionista acepta, y el paciente ve «Tu nutricionista».
6. El menú «Solicitudes» lista el hilo.
7. Otro paciente en `/solicitudes/<id>` ve «No tienes acceso».
8. Con la fase 2 apagada, no hay menú «Solicitudes» ni vitrina.

## Lo que no debe pasar
- Pedir una cita sin consultas, tampoco llamando a la RPC directo.
- Que una consulta no vuelva al rechazar o cancelar.
- Que un tercero, u otro nutricionista, lea una solicitud o su hilo.
- Que la administración lea los chats de **citas**.
- `anon` con acceso a algo nuevo.
- Una solicitud dirigida visible en la bolsa de otros nutricionistas.
- Que alguien acepte por otro.
- Romper la bolsa sin dirigir, el registro, Pagos (comprobante sin número, ya desplegado), Profesionales, las citas y el chat de la ronda 21, las portadas o las animaciones.
- Botones sin acción, pantallas sin salida, scroll horizontal a 360 px.

## Después de la cadena (solo con el OK de la dueña)
1. Aplicar la migración 31 en la nube y comprobar con `--read-only`.
2. Hacer el build con `.env.nube`, `wrangler deploy` y `git push`.
