-- Migración 31 (ronda 22, XM1): planes por consultas, recetas sin límite y solicitud de nutricionista con chat.
-- Decisiones de la dueña (05/12/2026): Plan básico = 2 consultas al mes; Plan avanzado = 4.
-- Una consulta = una cita con psicólogo o nutricionista. Se descuenta al pedirla y se devuelve si se rechaza o cancela.
-- Las recetas ya no se cuentan. La solicitud de nutricionista lleva un mensaje y un hilo (paciente, nutricionista, admin).
-- Las funciones redefinidas se copian ENTERAS de su última versión; solo cambia lo que pide el plan.

-- ============ 1. Planes por consultas ============
alter table public.subscription_plans
  add column if not exists consult_quota int null check (consult_quota >= 0);

-- Se actualizan por nombre y solo si consult_quota es null, para no pisar lo que haya cambiado la administradora.
update public.subscription_plans
   set consult_quota = 2,
       features = array['2 consultas al mes con nutricionista o psicólogo',
                        'Calendario armado por tu nutricionista',
                        'Recetas de tu nutricionista',
                        'Chat con tus profesionales']
 where name = 'Plan básico' and consult_quota is null;

update public.subscription_plans
   set consult_quota = 4,
       features = array['4 consultas al mes con nutricionista o psicólogo',
                        'Calendario armado por tu nutricionista',
                        'Recetas de tu nutricionista',
                        'Chat con tus profesionales',
                        'Seguimiento semanal']
 where name = 'Plan avanzado' and consult_quota is null;

alter table public.patient_subscriptions
  add column if not exists consults_left int not null default 0 check (consults_left >= 0);

-- Cita: la suscripción a la que se descontó la consulta (para devolverla).
alter table public.appointments
  add column if not exists subscription_id uuid null references public.patient_subscriptions(id) on delete set null;

-- Aprobar una suscripción: saldo de recetas y de consultas = saldo vigente anterior + cuota del plan nuevo.
-- Copia de mark_invoice_paid (migración 27) con las consultas añadidas.
create or replace function public.mark_invoice_paid(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_inv public.invoices;
  v_new_n public.subscriptions;
  v_old_n public.subscriptions;
  v_new_p public.patient_subscriptions;
  v_old_p public.patient_subscriptions;
  v_base timestamptz;
  v_saldo int;
  v_saldo_c int;
  v_quota int;
  v_cquota int;
  v_nutri uuid;
begin
  if auth.uid() is null then raise exception 'SIN_SESION' using errcode = '42501'; end if;
  select * into v_inv from public.invoices i where i.id = p_id for update;
  if not found then raise exception 'NO_EXISTE' using errcode = 'P0001'; end if;
  if not (public.is_admin() or (v_inv.payee_id is not null and v_inv.payee_id = auth.uid())) then
    raise exception 'NO_PERMITIDO' using errcode = '42501';
  end if;
  if v_inv.status not in ('pendiente', 'reportada') then
    raise exception 'ESTADO_INVALIDO' using errcode = 'P0001';
  end if;

  update public.invoices i set status = 'pagada', paid_at = now() where i.id = p_id;

  if v_inv.kind = 'suscripcion' and v_inv.subscription_id is not null then
    select * into v_new_n from public.subscriptions s where s.id = v_inv.subscription_id for update;
    v_base := now();
    select * into v_old_n from public.subscriptions s
     where s.nutritionist_id = v_new_n.nutritionist_id and s.status = 'activa' and s.id <> v_new_n.id
     for update;
    if found then
      if v_old_n.current_period_end > now() and v_old_n.plan_id = v_new_n.plan_id then
        v_base := v_old_n.current_period_end;   -- renovación: se suma al vencimiento actual
      end if;
      update public.subscriptions s set status = 'cancelada' where s.id = v_old_n.id;
    end if;
    update public.subscriptions s
       set status = 'activa', current_period_end = v_base + interval '30 days'
     where s.id = v_new_n.id;
  end if;

  if v_inv.kind = 'suscripcion_paciente' and v_inv.patient_subscription_id is not null then
    select * into v_new_p from public.patient_subscriptions s where s.id = v_inv.patient_subscription_id for update;
    v_base := now();
    v_saldo := 0;
    v_saldo_c := 0;
    select * into v_old_p from public.patient_subscriptions s
     where s.patient_id = v_new_p.patient_id and s.status = 'activa' and s.id <> v_new_p.id
     for update;
    if found then
      if v_old_p.current_period_end > now() then
        v_saldo := v_old_p.recipes_left;        -- las recetas que quedan se conservan
        v_saldo_c := v_old_p.consults_left;     -- y las consultas que quedan
        if v_old_p.plan_id = v_new_p.plan_id then
          v_base := v_old_p.current_period_end; -- renovación anticipada: se suma al vencimiento
        end if;
      end if;
      update public.patient_subscriptions s set status = 'cancelada' where s.id = v_old_p.id;
    end if;
    select coalesce(p.recipe_quota, 0), coalesce(p.consult_quota, 0) into v_quota, v_cquota
      from public.subscription_plans p where p.id = v_new_p.plan_id;
    update public.patient_subscriptions s
       set status = 'activa',
           current_period_end = v_base + interval '30 days',
           recipes_left = v_saldo + v_quota,
           consults_left = v_saldo_c + v_cquota
     where s.id = v_new_p.id;

    -- Nutricionista elegido: se asigna directo si sigue siendo nutricionista y tiene cupo.
    -- El candado por nutricionista evita que dos aprobaciones superen el cupo.
    v_nutri := null;
    if v_new_p.nutritionist_id is not null then
      perform pg_advisory_xact_lock(hashtext(v_new_p.nutritionist_id::text));
      if exists (select 1 from public.profiles p
                  where p.id = v_new_p.nutritionist_id and p.role = 'nutricionista')
         and (select count(*)::int from public.care_requests c
               where c.nutritionist_id = v_new_p.nutritionist_id and c.status = 'aceptada'
                 and c.patient_id <> v_inv.payer_id)
             < public.nutri_patient_quota(v_new_p.nutritionist_id) then
        v_nutri := v_new_p.nutritionist_id;
      end if;
    end if;

    if v_nutri is not null then
      -- Una sola aceptada: la abierta se cancela y la de otro nutricionista se finaliza.
      update public.care_requests c set status = 'cancelada', closed_at = now()
       where c.patient_id = v_inv.payer_id and c.status = 'abierta';
      update public.care_requests c set status = 'finalizada', closed_at = now()
       where c.patient_id = v_inv.payer_id and c.status = 'aceptada'
         and c.nutritionist_id is distinct from v_nutri;
      if not exists (select 1 from public.care_requests c
                      where c.patient_id = v_inv.payer_id and c.status = 'aceptada'
                        and c.nutritionist_id = v_nutri) then
        insert into public.care_requests (patient_id, nutritionist_id, status, message, accepted_at)
        values (v_inv.payer_id, v_nutri, 'aceptada', 'Suscripción aprobada: nutricionista elegido', now());
      end if;
      perform public.notify(v_inv.payer_id, 'suscripcion_asignada', 'Tu nutricionista fue asignado',
                            'Tu suscripción está activa y ya tienes a tu nutricionista.',
                            '/mi-panel?tab=nutricionista');
      perform public.notify(v_nutri, 'suscripcion_asignada', 'Tienes un paciente nuevo',
                            'Una suscripción aprobada quedó asignada a tu lista de pacientes.',
                            '/nutri/pacientes');
    elsif not exists (select 1 from public.care_requests c
                       where c.patient_id = v_inv.payer_id and c.status in ('abierta', 'aceptada')) then
      -- Sin nutricionista elegido o sin cupo: solicitud abierta para que una nutricionista la tome.
      insert into public.care_requests (patient_id, status, message)
      values (v_inv.payer_id, 'abierta', 'Suscripción activa: continuar después de la semana gratis');
    end if;
    if v_nutri is null then
      -- El elegido ya no tiene cupo (o ya no es nutricionista): el dato queda fiel, sin nutricionista asignado.
      -- Va fuera del elsif: también aplica cuando la paciente ya tenía una solicitud abierta o aceptada.
      update public.patient_subscriptions s set nutritionist_id = null where s.id = v_new_p.id;
    end if;
  end if;
end $$;
revoke all on function public.mark_invoice_paid(uuid) from public, anon;
grant execute on function public.mark_invoice_paid(uuid) to authenticated;

-- Saldo de consultas: {left, quota, period_end} de la suscripción vigente, o null si no tiene.
create or replace function public.patient_consult_balance() returns json
language plpgsql stable security definer set search_path = public as $$
declare
  v_left int;
  v_quota int;
  v_end timestamptz;
begin
  if auth.uid() is null then return null; end if;
  select s.consults_left, coalesce(pl.consult_quota, 0), s.current_period_end into v_left, v_quota, v_end
    from public.patient_subscriptions s join public.subscription_plans pl on pl.id = s.plan_id
   where s.patient_id = auth.uid() and s.status = 'activa' and s.current_period_end > now()
   order by s.created_at desc limit 1;
  if not found then return null; end if;
  return json_build_object('left', v_left, 'quota', v_quota, 'period_end', v_end);
end $$;
revoke all on function public.patient_consult_balance() from public, anon;
grant execute on function public.patient_consult_balance() to authenticated;

-- Recetas sin límite: deliver_prescription ya no exige ni descuenta recipes_left.
-- Copia de la migración 10 (recetas) con el bloque de recetas quitado. Sigue exigiendo suscripción en plataforma.
create or replace function public.deliver_prescription(p_id uuid) returns public.prescriptions
language plpgsql security definer set search_path = public as $$
declare
  v_rx public.prescriptions;
  v_origin text;
begin
  if not public.is_staff() then raise exception 'SOLO_NUTRICIONISTA' using errcode = '42501'; end if;
  if not public.phase_on(2) then raise exception 'FASE_NO_ACTIVA' using errcode = 'P0001'; end if;
  select * into v_rx from public.prescriptions r where r.id = p_id for update;
  if not found then raise exception 'NO_EXISTE' using errcode = 'P0001'; end if;
  if not (public.is_admin() or public.is_my_patient(v_rx.patient_id)) then
    raise exception 'NO_ES_TU_PACIENTE' using errcode = '42501';
  end if;
  if v_rx.status <> 'borrador' then raise exception 'RECETA_CERRADA' using errcode = 'P0001'; end if;

  select c.origin into v_origin from public.care_requests c
   where c.patient_id = v_rx.patient_id and c.status = 'aceptada'
   order by c.accepted_at desc nulls last limit 1;
  if coalesce(v_origin, 'plataforma') = 'plataforma' then
    if not public.patient_subscription_active(v_rx.patient_id) then
      raise exception 'SIN_SUSCRIPCION_PACIENTE' using errcode = 'P0001';
    end if;
  end if;

  update public.prescriptions r
     set status = 'entregada', delivered_at = now(), counts_against_patient = false
   where r.id = p_id
  returning * into v_rx;
  perform public.notify(v_rx.patient_id, 'receta_nueva', 'Tienes una receta nueva',
                        'Tu nutricionista te envió una receta: ' || v_rx.title, '/mi-panel?tab=calendario');
  return v_rx;
end $$;
revoke all on function public.deliver_prescription(uuid) from public, anon;
grant execute on function public.deliver_prescription(uuid) to authenticated;

-- Pedir una cita: descuenta una consulta de la suscripción vigente (también con aprobación automática).
-- Copia de la migración 29 con SIN_CONSULTAS, la suscripción guardada y el descuento.
create or replace function public.request_appointment(p_professional uuid, p_kind text, p_date date,
                                                      p_slot text, p_mode text, p_message text)
returns public.appointments
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_hoy date := (now() at time zone 'America/Guayaquil')::date;
  v_msg text := btrim(coalesce(p_message, ''));
  v_auto_on boolean;
  v_auto_reply text;
  v_auto boolean := false;
  v_at timestamptz;
  v_sub public.patient_subscriptions;
  v_row public.appointments;
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  select p.role::text into v_role from public.profiles p where p.id = v_uid;
  if v_role is distinct from 'usuario' then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;

  select * into v_sub from public.patient_subscriptions s
   where s.patient_id = v_uid and s.status = 'activa' and s.current_period_end > now()
   order by s.created_at desc limit 1
     for update;
  if not found then
    raise exception 'SIN_SUSCRIPCION' using errcode = 'P0001';
  end if;
  if v_sub.consults_left <= 0 then
    raise exception 'SIN_CONSULTAS' using errcode = 'P0001';
  end if;

  if p_kind not in ('psicologia', 'nutricion') then raise exception 'DATOS_INVALIDOS' using errcode = 'P0001'; end if;
  if p_kind = 'psicologia' then
    if not public.phase_on(3) then raise exception 'FASE_NO_ACTIVA' using errcode = 'P0001'; end if;
    if not exists (select 1 from public.profiles p where p.id = p_professional and p.role = 'psicologo') then
      raise exception 'PROFESIONAL_NO_VALIDO' using errcode = 'P0001';
    end if;
  else
    if not public.phase_on(2) then raise exception 'FASE_NO_ACTIVA' using errcode = 'P0001'; end if;
    if not exists (select 1 from public.care_requests c
                    where c.patient_id = v_uid and c.status = 'aceptada' and c.nutritionist_id = p_professional) then
      raise exception 'PROFESIONAL_NO_VALIDO' using errcode = 'P0001';
    end if;
  end if;

  if p_date is null or p_date < v_hoy + 1 or p_date > v_hoy + 60 then
    raise exception 'CITA_FECHA' using errcode = 'P0001';
  end if;
  if p_slot not in ('manana', 'tarde') or p_mode not in ('online', 'presencial') then
    raise exception 'DATOS_INVALIDOS' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_uid::text || ':' || p_professional::text));
  if (select count(*) from public.appointments a
       where a.patient_id = v_uid and a.professional_id = p_professional and a.status = 'pendiente') >= 2 then
    raise exception 'CITA_LIMITE' using errcode = 'P0001';
  end if;
  if char_length(v_msg) not between 3 and 1000 then raise exception 'CITA_MENSAJE' using errcode = 'P0001'; end if;

  select p.auto_approve, p.auto_reply into v_auto_on, v_auto_reply
    from public.profiles p where p.id = p_professional;
  v_auto := coalesce(v_auto_on, false) and v_auto_reply is not null;
  -- Día preferido a las 9:00 (mañana) o a las 15:00 (tarde), hora de Guayaquil.
  v_at := (p_date + case when p_slot = 'manana' then time '09:00' else time '15:00' end)
          at time zone 'America/Guayaquil';

  if p_kind = 'psicologia' then
    perform set_config('activa.allow_psico_change', 'on', true);
    update public.profiles set preferred_psychologist = p_professional where id = v_uid;
    -- Se cierra enseguida: el ajuste es local a la transacción y no debe seguir abierto.
    perform set_config('activa.allow_psico_change', 'off', true);
  end if;

  update public.patient_subscriptions s set consults_left = s.consults_left - 1 where s.id = v_sub.id;

  insert into public.appointments (patient_id, professional_id, kind, preferred_date, slot, mode, status, scheduled_at, subscription_id)
  values (v_uid, p_professional, p_kind, p_date, p_slot, p_mode,
          case when v_auto then 'aprobada' else 'pendiente' end,
          case when v_auto then v_at end, v_sub.id)
  returning * into v_row;

  insert into public.appointment_messages (appointment_id, sender_id, body, event, is_auto, created_at)
  values (v_row.id, v_uid, v_msg, 'solicitud', false, now());

  if v_auto then
    insert into public.appointment_messages (appointment_id, sender_id, body, event, is_auto, created_at)
    values (v_row.id, p_professional, v_auto_reply, 'aprobada', true, now() + interval '1 second');
    perform public.notify_cita(v_uid, v_row.id, 'Tu cita fue aprobada',
                               'Tu cita quedó aprobada. Revisa el chat para ver los detalles.');
    perform public.notify_cita(p_professional, v_row.id, 'Cita aprobada automáticamente',
                               'Se aprobó una cita nueva con tu respuesta automática.');
  else
    perform public.notify_cita(p_professional, v_row.id, 'Nueva solicitud de cita',
                               'Tienes una solicitud de cita nueva. Revísala y respóndela.');
  end if;

  return v_row;
end $$;

-- Responder una solicitud de cita: rechazar devuelve la consulta; aprobar no cambia nada.
-- Copia de la migración 29 con la devolución.
create or replace function public.respond_appointment(p_id uuid, p_approve boolean, p_message text,
                                                      p_at timestamptz default null)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_row public.appointments;
  v_msg text := btrim(coalesce(p_message, ''));
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  select * into v_row from public.appointments a
   where a.id = p_id and a.professional_id = v_uid for update;
  if not found then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  if v_row.status <> 'pendiente' then raise exception 'ESTADO_INVALIDO' using errcode = 'P0001'; end if;
  if p_approve and (p_at is null or p_at <= now()) then raise exception 'CITA_FECHA' using errcode = 'P0001'; end if;
  if char_length(v_msg) not between 3 and 1000 then raise exception 'CITA_MENSAJE' using errcode = 'P0001'; end if;
  update public.appointments a
     set status = case when p_approve then 'aprobada' else 'rechazada' end,
         scheduled_at = case when p_approve then p_at else null end,
         updated_at = now()
   where a.id = p_id;
  insert into public.appointment_messages (appointment_id, sender_id, body, event)
  values (p_id, v_uid, v_msg, case when p_approve then 'aprobada' else 'rechazada' end);
  if not p_approve then
    -- Se devuelve la consulta a la misma suscripción, si sigue vigente.
    update public.patient_subscriptions s set consults_left = s.consults_left + 1
     where s.id = v_row.subscription_id and s.status = 'activa' and s.current_period_end > now();
  end if;
  if p_approve then
    perform public.notify_cita(v_row.patient_id, p_id, 'Tu cita fue aprobada',
                               'Tu cita quedó aprobada. Revisa el chat para ver los detalles.');
  else
    perform public.notify_cita(v_row.patient_id, p_id, 'Tu cita no fue aprobada',
                               'El profesional respondió en el chat de tu cita.');
  end if;
end $$;

-- Cancelar una cita: devuelve la consulta a la misma suscripción, si sigue vigente.
-- Copia de la migración 29 con la devolución.
create or replace function public.cancel_appointment(p_id uuid, p_message text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_row public.appointments;
  v_msg text := btrim(coalesce(p_message, ''));
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  select * into v_row from public.appointments a
   where a.id = p_id and (a.patient_id = v_uid or a.professional_id = v_uid) for update;
  if not found then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  if not (v_row.status = 'pendiente' or (v_row.status = 'aprobada' and v_row.scheduled_at > now())) then
    raise exception 'ESTADO_INVALIDO' using errcode = 'P0001';
  end if;
  if char_length(v_msg) not between 3 and 1000 then raise exception 'CITA_MENSAJE' using errcode = 'P0001'; end if;
  update public.appointments a
     set status = 'cancelada', cancelled_by = v_uid, updated_at = now()
   where a.id = p_id;
  insert into public.appointment_messages (appointment_id, sender_id, body, event)
  values (p_id, v_uid, v_msg, 'cancelada');
  update public.patient_subscriptions s set consults_left = s.consults_left + 1
   where s.id = v_row.subscription_id and s.status = 'activa' and s.current_period_end > now();
  perform public.notify_cita(
    case when v_row.patient_id = v_uid then v_row.professional_id else v_row.patient_id end, p_id,
    'Cita cancelada', 'Se canceló una cita. Revisa el chat para ver el motivo.');
end $$;

-- ============ 2. Pedir nutricionista con mensaje ============

-- El mensaje de la solicitud llega hasta 1000 caracteres (antes, 500).
alter table public.care_requests drop constraint if exists care_requests_message_check;
alter table public.care_requests add constraint care_requests_message_check check (char_length(message) <= 1000);

-- Solicitud dirigida: solo la ven su nutricionista, la administración y el paciente. La bolsa sigue igual.
drop policy if exists care_requests_read on public.care_requests;
create policy care_requests_read on public.care_requests for select to authenticated
  using (patient_id = auth.uid() or public.is_admin()
         or (public.is_staff() and ((status = 'abierta' and nutritionist_id is null)
                                    or nutritionist_id = auth.uid())));

-- Un aviso de nutricionista ya no avisa a todos: la dirigida avisa a su nutricionista y a la administración
-- desde request_nutritionist (sin duplicar).
create or replace function public.notify_care_request_created() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r record;
begin
  if new.status <> 'abierta' or new.nutritionist_id is not null then return null; end if;
  for r in select p.id from public.profiles p where p.role in ('nutricionista', 'admin') loop
    perform public.notify(r.id, 'solicitud_nueva', 'Nueva solicitud de atención',
                          'Hay un paciente esperando atención.', '/nutri/solicitudes');
  end loop;
  return null;
end $$;

-- Hilo de la solicitud: el primer mensaje es el del paciente; después, las respuestas.
create table if not exists public.care_request_messages (
  id uuid primary key default gen_random_uuid(),
  care_request_id uuid not null references public.care_requests(id) on delete cascade,
  sender_id uuid not null references public.profiles(id),
  body text not null check (char_length(body) between 1 and 1000),
  event text null check (event in ('solicitud', 'aceptada', 'rechazada', 'cancelada')),
  created_at timestamptz not null default now()
);
create index if not exists care_request_messages_idx on public.care_request_messages(care_request_id, created_at);

alter table public.care_request_messages enable row level security;
drop policy if exists care_request_messages_read on public.care_request_messages;
create policy care_request_messages_read on public.care_request_messages for select to authenticated
  using (exists (select 1 from public.care_requests c
                  where c.id = care_request_messages.care_request_id
                    and (c.patient_id = auth.uid() or c.nutritionist_id = auth.uid() or public.is_admin())));
-- Sin escritura directa: solo por RPC.
revoke all on public.care_request_messages from anon, authenticated;
grant select on public.care_request_messages to authenticated;

-- Aviso sin duplicar de la solicitud (kind 'solicitud', enlace /solicitudes/<id>).
create or replace function public.notify_solicitud(p_user uuid, p_req uuid, p_title text, p_body text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.notifications n
     set title = p_title, body = p_body, created_at = now()
   where n.user_id = p_user and n.kind = 'solicitud' and n.read_at is null
     and n.link = '/solicitudes/' || p_req::text;
  if not found then
    insert into public.notifications (user_id, kind, title, body, link)
    values (p_user, 'solicitud', p_title, p_body, '/solicitudes/' || p_req::text);
  end if;
end $$;
revoke all on function public.notify_solicitud(uuid, uuid, text, text) from public, anon, authenticated;

-- Nutricionistas aprobados (vitrina). Con la fase 2 apagada: []. Sin correo.
create or replace function public.list_nutritionists() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  if not public.phase_on(2) then return '[]'::json; end if;
  return (
    select coalesce(json_agg(json_build_object(
             'id', p.id, 'full_name', p.full_name, 'avatar_url', p.avatar_path,
             'specialty', p.specialty, 'years_experience', p.years_experience, 'bio', p.bio,
             'has_room', (select count(*)::int from public.care_requests c
                           where c.nutritionist_id = p.id and c.status = 'aceptada')
                         < public.nutri_patient_quota(p.id))
           order by p.full_name), '[]'::json)
      from public.profiles p
     where p.role = 'nutricionista'
  );
end $$;

-- El paciente pide a un nutricionista con un mensaje. Una abierta se actualiza; si no, se inserta.
create or replace function public.request_nutritionist(p_nutritionist uuid, p_message text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_msg text := btrim(coalesce(p_message, ''));
  v_id uuid;
  r record;
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  if not public.phase_on(2) then raise exception 'FASE_NO_ACTIVA' using errcode = 'P0001'; end if;
  select p.role::text into v_role from public.profiles p where p.id = v_uid;
  if v_role is distinct from 'usuario' then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.patient_subscriptions s
                  where s.patient_id = v_uid and s.status = 'activa' and s.current_period_end > now()) then
    raise exception 'SIN_SUSCRIPCION' using errcode = 'P0001';
  end if;
  if char_length(v_msg) not between 10 and 1000 then raise exception 'SOLICITUD_MENSAJE' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.profiles p where p.id = p_nutritionist and p.role = 'nutricionista') then
    raise exception 'PROFESIONAL_NO_VALIDO' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.care_requests c where c.patient_id = v_uid and c.status = 'aceptada') then
    raise exception 'NUTRI_YA_ASIGNADO' using errcode = 'P0001';
  end if;

  -- Candado por nutricionista: dos pacientes no superan el cupo a la vez.
  perform pg_advisory_xact_lock(hashtext(p_nutritionist::text));
  if (select count(*)::int from public.care_requests c
       where c.nutritionist_id = p_nutritionist and c.status = 'aceptada')
     >= public.nutri_patient_quota(p_nutritionist) then
    raise exception 'NUTRI_SIN_CUPO' using errcode = 'P0001';
  end if;

  select c.id into v_id from public.care_requests c
   where c.patient_id = v_uid and c.status = 'abierta' for update;
  if found then
    update public.care_requests c set nutritionist_id = p_nutritionist, message = v_msg where c.id = v_id;
  else
    insert into public.care_requests (patient_id, nutritionist_id, status, message)
    values (v_uid, p_nutritionist, 'abierta', v_msg)
    returning id into v_id;
  end if;

  insert into public.care_request_messages (care_request_id, sender_id, body, event)
  values (v_id, v_uid, v_msg, 'solicitud');

  perform public.notify_solicitud(p_nutritionist, v_id, 'Nueva solicitud de un paciente',
                                  'Un paciente te pidió atención. Revisa su mensaje.');
  for r in select p.id from public.profiles p where p.role = 'admin' loop
    perform public.notify_solicitud(r.id, v_id, 'Nueva solicitud de nutricionista',
                                    'Un paciente pidió a un nutricionista.');
  end loop;
  return v_id;
end $$;

-- Aceptar solo la bolsa o la dirigida a una: una dirigida la acepta solo su nutricionista.
-- Copia de la última versión (migración 20261124000012) con esa regla.
create or replace function public.accept_care_request(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_quota int;
  v_used int;
begin
  if not public.is_staff() then raise exception 'SOLO_NUTRICIONISTA' using errcode = '42501'; end if;
  if not public.phase_on(2) then raise exception 'FASE_NO_ACTIVA' using errcode = 'P0001'; end if;
  if exists (select 1 from public.care_requests c
              where c.id = p_id and c.status = 'abierta'
                and c.nutritionist_id is not null and c.nutritionist_id <> auth.uid()) then
    raise exception 'NO_PERMITIDO' using errcode = 'P0001';
  end if;
  if public.my_role() = 'nutricionista' then
    if public.subscription_active(auth.uid()) then
      -- Bloquea la suscripción vigente para que dos aceptaciones no superen el cupo.
      select p.patient_quota into v_quota
        from public.subscriptions s join public.subscription_plans p on p.id = s.plan_id
       where s.nutritionist_id = auth.uid() and s.status = 'activa' and s.current_period_end > now()
       order by s.created_at desc limit 1
         for update of s;
    else
      -- Sin suscripción: cupo gratis, con un bloqueo por nutricionista.
      perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
      v_quota := public.nutri_patient_quota(auth.uid());
    end if;
    select count(*)::int into v_used from public.care_requests c
     where c.nutritionist_id = auth.uid() and c.status = 'aceptada';
    if v_used >= v_quota then raise exception 'CUPO_PLAN_LLENO' using errcode = 'P0001'; end if;
  end if;

  update public.care_requests c
     set status = 'aceptada', nutritionist_id = auth.uid(), accepted_at = now()
   where c.id = p_id and c.status = 'abierta';
  if not found then raise exception 'YA_TOMADA' using errcode = 'P0001'; end if;
end $$;
revoke all on function public.accept_care_request(uuid) from public, anon;
grant execute on function public.accept_care_request(uuid) to authenticated;

-- Bolsa de solicitudes abiertas. Incluye las dirigidas a quien consulta (y todas, si es admin).
-- La columna nueva «directed» dice si la solicitud va dirigida a un nutricionista (el de la bolsa es false).
drop function if exists public.list_open_care_requests();
create function public.list_open_care_requests()
returns table (id uuid, patient_id uuid, status text, message text, created_at timestamptz,
               patient_name text, patient_age int, patient_sex text, patient_goal text, directed boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'SOLO_NUTRICIONISTA' using errcode = '42501'; end if;
  return query
    select c.id, c.patient_id, c.status, c.message, c.created_at,
           p.full_name,
           date_part('year', age(current_date, p.birth_date))::int,
           p.sex,
           coalesce(i.goal, p.goal),
           c.nutritionist_id is not null
      from public.care_requests c
      join public.profiles p on p.id = c.patient_id
      left join public.patient_intakes i on i.user_id = c.patient_id
     where c.status = 'abierta'
       and (c.nutritionist_id is null or c.nutritionist_id = auth.uid() or public.is_admin())
     order by c.created_at asc;
end $$;
revoke all on function public.list_open_care_requests() from public, anon;
grant execute on function public.list_open_care_requests() to authenticated;

-- Hilo: solo participantes (paciente, su nutricionista y la administración).
create or replace function public.get_care_thread(p_id uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_row public.care_requests;
  v_pat public.profiles;
  v_nut public.profiles;
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  select * into v_row from public.care_requests c where c.id = p_id;
  if not found or not (v_row.patient_id = v_uid or v_row.nutritionist_id = v_uid or public.is_admin()) then
    raise exception 'NO_PERMITIDO' using errcode = 'P0001';
  end if;
  select * into v_pat from public.profiles p where p.id = v_row.patient_id;
  if v_row.nutritionist_id is not null then
    select * into v_nut from public.profiles p where p.id = v_row.nutritionist_id;
  end if;
  return json_build_object(
    'id', v_row.id, 'status', v_row.status, 'created_at', v_row.created_at,
    'patient', json_build_object('id', v_pat.id, 'full_name', v_pat.full_name, 'avatar_url', v_pat.avatar_path),
    'nutritionist', case when v_row.nutritionist_id is null then null
                         else json_build_object('id', v_nut.id, 'full_name', v_nut.full_name, 'avatar_url', v_nut.avatar_path) end,
    'can_respond', v_row.nutritionist_id = v_uid and v_row.status = 'abierta',
    'can_write', v_row.status in ('abierta', 'aceptada'));
end $$;

-- Mensajes del hilo, en orden. La administración aparece como «Administración VITGO».
create or replace function public.list_care_messages(p_id uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not exists (select 1 from public.care_requests c
                                   where c.id = p_id
                                     and (c.patient_id = v_uid or c.nutritionist_id = v_uid or public.is_admin())) then
    raise exception 'NO_PERMITIDO' using errcode = 'P0001';
  end if;
  return (
    select coalesce(json_agg(json_build_object(
             'id', m.id, 'care_request_id', m.care_request_id, 'sender_id', m.sender_id,
             'sender_name', case when s.role::text = 'admin' then 'Administración VITGO' else s.full_name end,
             'sender_role', s.role::text, 'body', m.body, 'event', m.event, 'created_at', m.created_at)
           order by m.created_at, m.id), '[]'::json)
      from public.care_request_messages m join public.profiles s on s.id = m.sender_id
     where m.care_request_id = p_id
  );
end $$;

-- Mensaje en el hilo: 1..1000. Con la solicitud finalizada o cancelada, el chat está cerrado.
create or replace function public.send_care_message(p_id uuid, p_body text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_row public.care_requests;
  v_body text := btrim(coalesce(p_body, ''));
  r record;
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  select * into v_row from public.care_requests c where c.id = p_id for update;
  if not found or not (v_row.patient_id = v_uid or v_row.nutritionist_id = v_uid or public.is_admin()) then
    raise exception 'NO_PERMITIDO' using errcode = 'P0001';
  end if;
  if v_row.status not in ('abierta', 'aceptada') then raise exception 'CHAT_CERRADO' using errcode = 'P0001'; end if;
  if char_length(v_body) not between 1 and 1000 then raise exception 'SOLICITUD_MENSAJE' using errcode = 'P0001'; end if;
  insert into public.care_request_messages (care_request_id, sender_id, body) values (p_id, v_uid, v_body);

  -- Avisa a los otros participantes; nadie se avisa a sí mismo.
  if v_row.patient_id <> v_uid then
    perform public.notify_solicitud(v_row.patient_id, p_id, 'Mensaje nuevo en tu solicitud',
                                    'Tienes un mensaje nuevo en el chat de tu solicitud.');
  end if;
  if v_row.nutritionist_id is not null and v_row.nutritionist_id <> v_uid then
    perform public.notify_solicitud(v_row.nutritionist_id, p_id, 'Mensaje nuevo en una solicitud',
                                    'Tienes un mensaje nuevo en el chat de una solicitud.');
  end if;
  for r in select p.id from public.profiles p where p.role = 'admin' and p.id <> v_uid loop
    perform public.notify_solicitud(r.id, p_id, 'Mensaje nuevo en una solicitud',
                                    'Tienes un mensaje nuevo en el chat de una solicitud.');
  end loop;
end $$;

-- El nutricionista dirigido responde. Aceptar = accept_care_request (cupo incluido) + mensaje «aceptada».
-- Rechazar = cancelada + mensaje «rechazada»; el paciente puede pedir a otro.
create or replace function public.respond_care_request(p_id uuid, p_accept boolean, p_message text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_row public.care_requests;
  v_msg text := btrim(coalesce(p_message, ''));
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  if public.my_role() is distinct from 'nutricionista' then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  select * into v_row from public.care_requests c where c.id = p_id for update;
  if not found or v_row.nutritionist_id is distinct from v_uid then
    raise exception 'NO_PERMITIDO' using errcode = 'P0001';
  end if;
  if v_row.status <> 'abierta' then raise exception 'ESTADO_INVALIDO' using errcode = 'P0001'; end if;
  if char_length(v_msg) not between 3 and 1000 then raise exception 'SOLICITUD_MENSAJE' using errcode = 'P0001'; end if;

  if p_accept then
    perform public.accept_care_request(p_id);   -- el aviso al paciente lo pone el trigger de aceptación
    insert into public.care_request_messages (care_request_id, sender_id, body, event)
    values (p_id, v_uid, v_msg, 'aceptada');
  else
    update public.care_requests c set status = 'cancelada', closed_at = now() where c.id = p_id;
    insert into public.care_request_messages (care_request_id, sender_id, body, event)
    values (p_id, v_uid, v_msg, 'rechazada');
    perform public.notify_solicitud(v_row.patient_id, p_id, 'Tu solicitud no fue aceptada',
                                    'El nutricionista respondió en el chat. Puedes pedir a otro.');
  end if;
end $$;

-- Lo que el paciente pidió, de lo más reciente a lo más antiguo: solicitudes de nutricionista (fase 2)
-- y citas (fase 3). Vacío si no es paciente.
create or replace function public.list_my_threads() returns json
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.profiles p where p.id = v_uid and p.role::text = 'usuario') then
    return '[]'::json;
  end if;
  return (
    with items as (
      select 'solicitud'::text as type, c.id, coalesce(n.full_name, '') as professional_name,
             'nutricionista'::text as professional_role, c.status::text as status,
             lm.body as last_message, coalesce(lm.created_at, c.created_at) as last_at,
             '/solicitudes/' || c.id::text as link
        from public.care_requests c
        left join public.profiles n on n.id = c.nutritionist_id
        left join lateral (select m.body, m.created_at from public.care_request_messages m
                            where m.care_request_id = c.id
                            order by m.created_at desc, m.id desc limit 1) lm on true
       where c.patient_id = v_uid and c.nutritionist_id is not null and public.phase_on(2)
      union all
      select 'cita'::text, a.id, o.full_name,
             case when a.kind = 'psicologia' then 'psicologo' else 'nutricionista' end,
             a.status::text, lm.body,
             coalesce(lm.created_at, a.created_at),
             '/citas/' || a.id::text
        from public.appointments a
        join public.profiles o on o.id = a.professional_id
        left join lateral (select m.body, m.created_at from public.appointment_messages m
                            where m.appointment_id = a.id
                            order by m.created_at desc, m.id desc limit 1) lm on true
       where a.patient_id = v_uid and public.phase_on(3)
    )
    select coalesce(json_agg(json_build_object(
             'type', i.type, 'id', i.id, 'professional_name', i.professional_name,
             'professional_role', i.professional_role, 'status', i.status,
             'last_message', i.last_message, 'last_at', i.last_at, 'link', i.link)
           order by i.last_at desc), '[]'::json)
      from items i
  );
end $$;

-- Solicitudes dirigidas abiertas o aceptadas, para la administración. No acepta en nombre de nadie.
create or replace function public.admin_list_care_requests() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  return (
    select coalesce(json_agg(json_build_object(
             'id', c.id, 'status', c.status, 'patient_name', pa.full_name,
             'nutritionist_name', n.full_name, 'last_message', lm.body,
             'last_at', coalesce(lm.created_at, c.created_at))
           order by coalesce(lm.created_at, c.created_at) desc), '[]'::json)
      from public.care_requests c
      join public.profiles pa on pa.id = c.patient_id
      join public.profiles n on n.id = c.nutritionist_id
      left join lateral (select m.body, m.created_at from public.care_request_messages m
                          where m.care_request_id = c.id
                          order by m.created_at desc, m.id desc limit 1) lm on true
     where c.nutritionist_id is not null and c.status in ('abierta', 'aceptada')
  );
end $$;

-- ============ Permisos (anon no tiene nada nuevo) ============
revoke all on function public.list_nutritionists() from public, anon;
grant execute on function public.list_nutritionists() to authenticated;
revoke all on function public.request_nutritionist(uuid, text) from public, anon;
grant execute on function public.request_nutritionist(uuid, text) to authenticated;
revoke all on function public.get_care_thread(uuid) from public, anon;
grant execute on function public.get_care_thread(uuid) to authenticated;
revoke all on function public.list_care_messages(uuid) from public, anon;
grant execute on function public.list_care_messages(uuid) to authenticated;
revoke all on function public.send_care_message(uuid, text) from public, anon;
grant execute on function public.send_care_message(uuid, text) to authenticated;
revoke all on function public.respond_care_request(uuid, boolean, text) from public, anon;
grant execute on function public.respond_care_request(uuid, boolean, text) to authenticated;
revoke all on function public.list_my_threads() from public, anon;
grant execute on function public.list_my_threads() to authenticated;
revoke all on function public.admin_list_care_requests() from public, anon;
grant execute on function public.admin_list_care_requests() to authenticated;
revoke all on function public.request_appointment(uuid, text, date, text, text, text) from public, anon;
grant execute on function public.request_appointment(uuid, text, date, text, text, text) to authenticated;
revoke all on function public.respond_appointment(uuid, boolean, text, timestamptz) from public, anon;
grant execute on function public.respond_appointment(uuid, boolean, text, timestamptz) to authenticated;
revoke all on function public.cancel_appointment(uuid, text) from public, anon;
grant execute on function public.cancel_appointment(uuid, text) to authenticated;
revoke all on function public.deliver_prescription(uuid) from public, anon;
grant execute on function public.deliver_prescription(uuid) to authenticated;
