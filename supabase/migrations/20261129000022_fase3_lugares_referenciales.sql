-- Fase 3 (XP1): datos referenciales para los lugares y check de completitud para la admin.
-- Llena SOLO columnas vacías según la tabla del diseño (docs/superpowers/specs/2026-11-29-fase3-psicologia-lugares-design.md):
--   price_from (y price_note si price_from estaba vacío), hours, services.
-- No toca verified_at (la admin lo marca al guardar), no pisa lo que ya existe, es idempotente.
-- Deporte del lugar = el primero de la lista (orden de prioridad) que tenga en place_sports; sin deporte → otras.

with ref(sport_id, rank, price_from, price_note, hours, services) as (values
  ('natacion',   1, 35, 'Plan mensual desde $35 (referencial)',
     '{"mon":[["06:00","20:00"]],"tue":[["06:00","20:00"]],"wed":[["06:00","20:00"]],"thu":[["06:00","20:00"]],"fri":[["06:00","20:00"]],"sat":[["06:00","20:00"]],"sun":[["08:00","14:00"]]}'::jsonb,
     array['piscina','duchas','casilleros','entrenador']::text[]),
  ('gimnasios',  2, 25, 'Plan mensual desde $25 (referencial)',
     '{"mon":[["06:00","22:00"]],"tue":[["06:00","22:00"]],"wed":[["06:00","22:00"]],"thu":[["06:00","22:00"]],"fri":[["06:00","22:00"]],"sat":[["07:00","18:00"]],"sun":[["08:00","14:00"]]}'::jsonb,
     array['duchas','casilleros','entrenador','parqueo']::text[]),
  ('funcional',  3, 35, 'Plan mensual desde $35 (referencial)',
     '{"mon":[["06:00","21:00"]],"tue":[["06:00","21:00"]],"wed":[["06:00","21:00"]],"thu":[["06:00","21:00"]],"fri":[["06:00","21:00"]],"sat":[["07:00","13:00"]],"sun":[]}'::jsonb,
     array['entrenador','clases_grupales']::text[]),
  ('boxeo',      4, 30, 'Plan mensual desde $30 (referencial)',
     '{"mon":[["07:00","21:00"]],"tue":[["07:00","21:00"]],"wed":[["07:00","21:00"]],"thu":[["07:00","21:00"]],"fri":[["07:00","21:00"]],"sat":[["08:00","13:00"]],"sun":[]}'::jsonb,
     array['entrenador','clases_grupales']::text[]),
  ('yoga',       5, 40, 'Plan mensual desde $40, clase suelta $8 (referencial)',
     '{"mon":[["07:00","20:00"]],"tue":[["07:00","20:00"]],"wed":[["07:00","20:00"]],"thu":[["07:00","20:00"]],"fri":[["07:00","20:00"]],"sat":[["07:00","20:00"]],"sun":[]}'::jsonb,
     array['clases_grupales']::text[]),
  ('baile',      6, 30, 'Plan mensual desde $30 (referencial)',
     '{"mon":[["16:00","21:00"]],"tue":[["16:00","21:00"]],"wed":[["16:00","21:00"]],"thu":[["16:00","21:00"]],"fri":[["16:00","21:00"]],"sat":[["09:00","13:00"]],"sun":[]}'::jsonb,
     array['clases_grupales']::text[]),
  ('colectivos', 7, 20, 'Alquiler de cancha por hora desde $20 (referencial)',
     '{"mon":[["08:00","23:00"]],"tue":[["08:00","23:00"]],"wed":[["08:00","23:00"]],"thu":[["08:00","23:00"]],"fri":[["08:00","23:00"]],"sat":[["08:00","23:00"]],"sun":[["08:00","23:00"]]}'::jsonb,
     array['parqueo']::text[]),
  ('otras',      8, 10, 'Desde $10 por visita (referencial)',
     '{"mon":[["08:00","20:00"]],"tue":[["08:00","20:00"]],"wed":[["08:00","20:00"]],"thu":[["08:00","20:00"]],"fri":[["08:00","20:00"]],"sat":[["08:00","20:00"]],"sun":[]}'::jsonb,
     array['parqueo']::text[])
),
elegido as (
  select p.id as place_id,
    coalesce(
      (select r.sport_id from public.place_sports ps join ref r on r.sport_id = ps.sport_id
        where ps.place_id = p.id order by r.rank limit 1),
      'otras') as sport_id
  from public.places p
)
update public.places p set
  price_from = coalesce(p.price_from, r.price_from),
  price_note = case when p.price_from is null then coalesce(p.price_note, r.price_note) else p.price_note end,
  hours = coalesce(p.hours, r.hours),
  services = case when cardinality(p.services) = 0 then r.services else p.services end
from elegido e
join ref r on r.sport_id = e.sport_id
where p.id = e.place_id
  and (p.price_from is null or p.hours is null or cardinality(p.services) = 0);

-- Conteo para el check de fase 3 (solo admin). Cuenta lugares publicados.
create or replace function public.admin_places_completeness() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'SOLO_ADMIN' using errcode = '42501'; end if;
  return (
    select json_build_object(
      'total', count(*),
      'with_price', count(*) filter (where price_from is not null),
      'with_hours', count(*) filter (where hours is not null),
      'with_services', count(*) filter (where cardinality(services) > 0),
      'verified', count(*) filter (where verified_at is not null))
    from public.places
    where published = true
  );
end $$;

revoke all on function public.admin_places_completeness() from public, anon;
grant execute on function public.admin_places_completeness() to authenticated;
