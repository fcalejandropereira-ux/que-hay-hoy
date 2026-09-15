-- ===========================================================================
-- Fase 2 — Storage para logos y portadas de negocio
--
-- Ruta de los archivos: <business_id>/<nombre>. La política comprueba que esa
-- primera carpeta corresponda a un negocio del que el usuario sea miembro.
-- ===========================================================================

-- La comparación se hace con business_id::text, no convirtiendo la carpeta a
-- uuid: si alguien sube un archivo a una carpeta que no es un uuid, la
-- conversión lanzaría una excepción en mitad de la política.
create or replace function private.is_business_member_by_folder(p_folder text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.business_members bm
    where bm.business_id::text = p_folder
      and bm.user_id = (select auth.uid())
  );
$$;

revoke execute on function private.is_business_member_by_folder(text) from public, anon;
grant execute on function private.is_business_member_by_folder(text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('business-logos', 'business-logos', true, 2097152,
   array['image/jpeg', 'image/png', 'image/webp']),
  ('business-covers', 'business-covers', true, 5242880,
   array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Los logos y portadas son de lectura pública"
  on storage.objects for select
  to public
  using (bucket_id in ('business-logos', 'business-covers'));

create policy "El equipo sube imágenes de su negocio"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('business-logos', 'business-covers')
    and private.is_business_member_by_folder((storage.foldername(name))[1])
  );

create policy "El equipo reemplaza imágenes de su negocio"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('business-logos', 'business-covers')
    and private.is_business_member_by_folder((storage.foldername(name))[1])
  );

create policy "El equipo borra imágenes de su negocio"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('business-logos', 'business-covers')
    and private.is_business_member_by_folder((storage.foldername(name))[1])
  );
