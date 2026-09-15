-- ===========================================================================
-- Fase 1 — Auth y perfiles
--
-- Crea:
--   1. public.profiles          perfil 1:1 con auth.users, creado por trigger
--   2. public.platform_admins   administradores de la plataforma
--   3. storage bucket avatars   imágenes de perfil
--
-- Todas las tablas nacen con Row Level Security activado y políticas
-- explícitas. Ver docs/SECURITY.md.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Utilidad: mantener updated_at al día
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

comment on function public.set_updated_at is
  'Trigger BEFORE UPDATE: refresca updated_at en cada modificación.';

-- ---------------------------------------------------------------------------
-- 1. profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  avatar_url text,
  bio text,
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint profiles_display_name_longitud
    check (char_length(display_name) between 2 and 60),
  constraint profiles_bio_longitud
    check (bio is null or char_length(bio) <= 280)
);

comment on table public.profiles is
  'Perfil de usuario, 1:1 con auth.users. Se crea por trigger al registrarse.';
comment on column public.profiles.onboarding_completed_at is
  'Null mientras el usuario no ha terminado el onboarding.';

alter table public.profiles enable row level security;

-- Lectura: por ahora cada usuario solo ve su propio perfil. Cuando existan
-- perfiles públicos (Fase 2+) se añadirá una vista con columnas limitadas,
-- no se abrirá esta tabla entera.
create policy "Cada usuario lee su propio perfil"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

-- Inserción: normalmente la hace el trigger. La política existe para que un
-- usuario pueda recrear su perfil si hiciera falta, nunca el de otro.
create policy "Cada usuario crea su propio perfil"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "Cada usuario actualiza su propio perfil"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Sin política de DELETE a propósito: el perfil se borra en cascada cuando se
-- elimina la cuenta en auth.users.

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 2. Creación automática del perfil al registrarse
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_display_name text;
begin
  v_display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), '')
  );

  -- Respeta la restricción de longitud de profiles_display_name_longitud.
  if v_display_name is null or char_length(v_display_name) < 2 then
    v_display_name := 'Usuario';
  elsif char_length(v_display_name) > 60 then
    v_display_name := left(v_display_name, 60);
  end if;

  insert into public.profiles (id, display_name)
  values (new.id, v_display_name)
  on conflict (id) do nothing;

  return new;
end;
$$;

comment on function public.handle_new_user is
  'Crea el perfil al registrarse un usuario. Garantiza que nunca exista un usuario autenticado sin perfil.';

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 3. platform_admins
--
-- Tabla aparte, y no una columna "role" en profiles, por dos motivos:
--   a) Un usuario puede actualizar su propio perfil; una columna de rol ahí
--      sería una vía directa de escalada de privilegios.
--   b) Las políticas de profiles necesitarán comprobar "es admin"; si el dato
--      viviera en profiles, la política se referenciaría a sí misma.
-- Ver docs/decisions/0011-rol-de-administrador.md
-- ---------------------------------------------------------------------------
create table public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users (id) on delete set null,
  note text
);

comment on table public.platform_admins is
  'Administradores de la plataforma. Solo se modifica con la clave secreta o desde el dashboard.';

alter table public.platform_admins enable row level security;

-- Sin ninguna política: ni anon ni authenticated pueden leerla ni escribirla.
-- El acceso queda reservado al rol de servicio.
revoke all on public.platform_admins from anon, authenticated;

create or replace function public.is_platform_admin(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.platform_admins pa where pa.user_id = uid
  );
$$;

comment on function public.is_platform_admin is
  'Comprueba si un usuario es administrador de la plataforma. Para usar dentro de políticas RLS.';

grant execute on function public.is_platform_admin(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Storage: bucket de avatares
--
-- Ruta de los archivos: <user_id>/<nombre>. La política comprueba que la
-- primera carpeta de la ruta sea el id del usuario.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152, -- 2 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "Los avatares son de lectura pública"
  on storage.objects for select
  to public
  using (bucket_id = 'avatars');

create policy "Cada usuario sube su propio avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Cada usuario reemplaza su propio avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Cada usuario borra su propio avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
