-- Crédito de la foto de cada lugar (revisión 2026-12-08): las fotos vienen de fuentes con licencia libre.
-- kind 'lugar' = foto del propio lugar; 'referencial' = foto de la actividad, no del lugar (se muestra así).
alter table public.places add column if not exists photo_credit jsonb;
alter table public.places drop constraint if exists places_photo_credit_check;
alter table public.places add constraint places_photo_credit_check check (
  photo_credit is null or (
    jsonb_typeof(photo_credit) = 'object'
    and photo_credit->>'kind' in ('lugar', 'referencial')
    and coalesce(photo_credit->>'author', '') <> ''
    and coalesce(photo_credit->>'license', '') <> ''
    and coalesce(photo_credit->>'source_url', '') ~ '^https://'
  )
);
comment on column public.places.photo_credit is 'Crédito de photo_url: {kind: lugar|referencial, author, license, license_url, source_url}.';
