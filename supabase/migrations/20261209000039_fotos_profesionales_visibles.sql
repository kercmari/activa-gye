-- Fotos de perfil de los profesionales visibles en las listas (pedido de la dueña, 2026-12-09).
-- Antes solo el dueño y el staff podían leer una foto del bucket privado `avatars`, así que pacientes y visitantes
-- veían iniciales en «Psicólogos disponibles», «Elige tu nutricionista» y «Mis profesionales».
-- Ahora cualquiera (también sin sesión) puede leer la foto de un nutricionista o psicólogo aprobado.
-- Las fotos de los pacientes siguen privadas (dueño y staff).

create or replace function public.es_foto_de_profesional(p_carpeta text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
     where p.id::text = p_carpeta
       and p.role::text in ('nutricionista', 'psicologo')
  );
$$;

revoke all on function public.es_foto_de_profesional(text) from public;
grant execute on function public.es_foto_de_profesional(text) to anon, authenticated;

drop policy if exists avatars_read_profesionales on storage.objects;
create policy avatars_read_profesionales on storage.objects for select to anon, authenticated
  using (bucket_id = 'avatars' and public.es_foto_de_profesional((storage.foldername(name))[1]));
