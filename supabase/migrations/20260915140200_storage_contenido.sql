-- ===========================================================================
-- Fase 3 — Storage para imágenes de productos y publicaciones
--
-- Misma convención que los logos y portadas: la ruta empieza por el id del
-- negocio y la política comprueba esa carpeta contra business_members.
-- ===========================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 3145728,
   array['image/jpeg', 'image/png', 'image/webp']),
  ('post-images', 'post-images', true, 3145728,
   array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Las imágenes de contenido son de lectura pública"
  on storage.objects for select
  to public
  using (bucket_id in ('product-images', 'post-images'));

create policy "El equipo sube imágenes de contenido"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('product-images', 'post-images')
    and private.is_business_member_by_folder((storage.foldername(name))[1])
  );

create policy "El equipo reemplaza imágenes de contenido"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('product-images', 'post-images')
    and private.is_business_member_by_folder((storage.foldername(name))[1])
  );

create policy "El equipo borra imágenes de contenido"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('product-images', 'post-images')
    and private.is_business_member_by_folder((storage.foldername(name))[1])
  );
