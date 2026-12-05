-- Conversaciones del nutricionista con sus pacientes (solicitudes dirigidas a él, abiertas o aceptadas),
-- con el último mensaje. Antes solo veía las abiertas: las aceptadas y sus mensajes no aparecían en ninguna lista.
-- Misma forma que admin_list_care_requests. Otro rol o fase 2 apagada: [].
create or replace function public.list_my_care_conversations() returns json
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'NO_PERMITIDO' using errcode = 'P0001'; end if;
  if public.my_role() is distinct from 'nutricionista' or not public.phase_on(2) then
    return '[]'::json;
  end if;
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
     where c.nutritionist_id = v_uid and c.status in ('abierta', 'aceptada')
  );
end $$;
revoke all on function public.list_my_care_conversations() from public, anon;
grant execute on function public.list_my_care_conversations() to authenticated;
