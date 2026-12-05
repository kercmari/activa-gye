-- Arreglo de la ronda 22 (05/12/2026): la lista de solicitudes abiertas no traía a quién va dirigida cada una,
-- y la página del nutricionista no podía mostrar «Solicitudes para ti» (las filtraba por nutritionist_id, que llegaba vacío).
-- Se agrega nutritionist_id al final; el resto de la función es igual a la de la migración 31.
drop function if exists public.list_open_care_requests();
create function public.list_open_care_requests()
returns table (id uuid, patient_id uuid, status text, message text, created_at timestamptz,
               patient_name text, patient_age int, patient_sex text, patient_goal text, directed boolean,
               nutritionist_id uuid)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'SOLO_NUTRICIONISTA' using errcode = '42501'; end if;
  return query
    select c.id, c.patient_id, c.status, c.message, c.created_at,
           p.full_name,
           date_part('year', age(current_date, p.birth_date))::int,
           p.sex,
           coalesce(i.goal, p.goal),
           c.nutritionist_id is not null,
           c.nutritionist_id
      from public.care_requests c
      join public.profiles p on p.id = c.patient_id
      left join public.patient_intakes i on i.user_id = c.patient_id
     where c.status = 'abierta'
       and (c.nutritionist_id is null or c.nutritionist_id = auth.uid() or public.is_admin())
     order by c.created_at asc;
end $$;
revoke all on function public.list_open_care_requests() from public, anon;
grant execute on function public.list_open_care_requests() to authenticated;
