-- ===========================================================================
-- Fase 2 — Negocios
--
-- Tres tablas y la primitiva de autorización que usarán todas las fases
-- siguientes: pertenecer a un negocio es tener una fila en business_members.
--
-- Decisiones que se materializan aquí:
--   · estado y verificación son columnas independientes
--   · la ubicación es geography(Point,4326) de PostGIS, no dos floats
--   · un usuario NO puede escribir status ni is_verified: no basta con RLS,
--     hace falta quitarle el privilegio sobre esas columnas
-- ===========================================================================

create extension if not exists postgis with schema extensions;
create extension if not exists unaccent with schema extensions;

create type public.business_status as enum (
  'pending',    -- recién registrado, solo visible para su equipo
  'approved',   -- visible al público
  'rejected',   -- revisado y no admitido
  'suspended'   -- admitido en su día y retirado después
);

create type public.business_role as enum ('owner', 'manager', 'editor');

-- ---------------------------------------------------------------------------
-- businesses
-- ---------------------------------------------------------------------------
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  category_id uuid not null references public.categories (id) on delete restrict,

  logo_url text,
  cover_url text,

  address text not null,
  location extensions.geography(Point, 4326),

  phone text,
  whatsapp text,
  website text,
  instagram text,
  facebook text,

  status public.business_status not null default 'pending',
  is_verified boolean not null default false,
  status_note text,

  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint businesses_slug_formato check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint businesses_name_longitud check (char_length(name) between 2 and 80),
  constraint businesses_description_longitud
    check (description is null or char_length(description) <= 1000),
  constraint businesses_address_longitud
    check (char_length(address) between 5 and 200)
);

comment on table public.businesses is
  'Negocios de la plataforma. status controla la visibilidad publica; is_verified es independiente y solo anade la insignia de verificado.';
comment on column public.businesses.location is
  'Punto geografico WGS84. Para consultas de cercania usar extensions.ST_DWithin.';

create index businesses_category_id_idx on public.businesses (category_id);
create index businesses_status_idx on public.businesses (status);
create index businesses_created_by_idx on public.businesses (created_by);
create index businesses_location_idx on public.businesses using gist (location);

create trigger businesses_set_updated_at
  before update on public.businesses
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- business_members — la relación usuario/negocio
-- ---------------------------------------------------------------------------
create table public.business_members (
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.business_role not null default 'editor',
  created_at timestamptz not null default now(),

  primary key (business_id, user_id)
);

comment on table public.business_members is
  'Quien administra que negocio y con que rol. Unica via de autorizacion sobre los recursos de un negocio.';

create index business_members_user_id_idx on public.business_members (user_id);

-- ---------------------------------------------------------------------------
-- business_hours
--
-- Una fila por tramo, no por día: muchos negocios de San Miguel cierran al
-- mediodía y necesitan dos tramos. weekday sigue la convención de PostgreSQL
-- (0 = domingo), la misma que devuelve extract(dow from ...).
-- ---------------------------------------------------------------------------
create table public.business_hours (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  opens_at time not null,
  closes_at time not null,
  created_at timestamptz not null default now(),

  unique (business_id, weekday, opens_at)
);

comment on table public.business_hours is
  'Tramos horarios. Si closes_at es menor que opens_at, el negocio cierra pasada la medianoche.';

create index business_hours_business_id_idx on public.business_hours (business_id, weekday);

-- ---------------------------------------------------------------------------
-- Funciones auxiliares de RLS
--
-- Van en `private` porque solo existen para usarse dentro de políticas, y son
-- security definer para que consultar business_members desde una política
-- sobre business_members no provoque recursión infinita.
-- ---------------------------------------------------------------------------
create or replace function private.is_business_member(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.business_members bm
    where bm.business_id = p_business_id
      and bm.user_id = (select auth.uid())
  );
$$;

create or replace function private.has_business_role(
  p_business_id uuid,
  p_roles public.business_role[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.business_members bm
    where bm.business_id = p_business_id
      and bm.user_id = (select auth.uid())
      and bm.role = any (p_roles)
  );
$$;

revoke execute on function private.is_business_member(uuid) from public, anon;
revoke execute on function private.has_business_role(uuid, public.business_role[]) from public, anon;
grant execute on function private.is_business_member(uuid) to authenticated;
grant execute on function private.has_business_role(uuid, public.business_role[]) to authenticated;

-- ---------------------------------------------------------------------------
-- Slug y valores por defecto
-- ---------------------------------------------------------------------------
create or replace function public.generate_business_slug(p_name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_base text;
  v_slug text;
  v_n integer := 1;
begin
  v_base := trim(both '-' from regexp_replace(
    lower(extensions.unaccent(p_name)), '[^a-z0-9]+', '-', 'g'
  ));

  if v_base = '' then
    v_base := 'negocio';
  end if;

  v_base := left(v_base, 60);
  v_slug := v_base;

  -- Se consulta sin RLS a propósito: el slug debe ser único frente a TODOS los
  -- negocios, incluidos los que quien registra no puede ver.
  while exists (select 1 from public.businesses b where b.slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;

  return v_slug;
end;
$$;

revoke execute on function public.generate_business_slug(text) from public, anon, authenticated;

create or replace function public.set_business_defaults()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.created_by := coalesce(new.created_by, (select auth.uid()));
  new.slug := coalesce(nullif(new.slug, ''), public.generate_business_slug(new.name));
  return new;
end;
$$;

create trigger businesses_set_defaults
  before insert on public.businesses
  for each row execute function public.set_business_defaults();

revoke execute on function public.set_business_defaults() from public, anon, authenticated;

-- Quien registra el negocio queda como propietario. Sin esto no habría forma
-- de crear la primera fila de business_members: la política de inserción exige
-- ser ya propietario.
create or replace function public.handle_new_business()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is not null then
    insert into public.business_members (business_id, user_id, role)
    values (new.id, new.created_by, 'owner')
    on conflict do nothing;
  end if;

  return new;
end;
$$;

create trigger businesses_crear_propietario
  after insert on public.businesses
  for each row execute function public.handle_new_business();

revoke execute on function public.handle_new_business() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Privilegios por columna
--
-- RLS decide QUÉ FILAS se pueden tocar, no QUÉ COLUMNAS. Para que un negocio
-- no pueda aprobarse ni verificarse a sí mismo hay que quitarle el privilegio
-- sobre esas columnas: es lo único que lo impide de verdad.
-- ---------------------------------------------------------------------------
revoke insert, update, delete on public.businesses from anon, authenticated;

grant insert (
  name, description, category_id, address, location,
  phone, whatsapp, website, instagram, facebook, logo_url, cover_url
) on public.businesses to authenticated;

grant update (
  name, description, category_id, address, location,
  phone, whatsapp, website, instagram, facebook, logo_url, cover_url
) on public.businesses to authenticated;

-- slug, status, is_verified, status_note, created_by y las marcas de tiempo
-- quedan fuera a propósito: las gestionan los triggers o la administración.

-- ---------------------------------------------------------------------------
-- Políticas RLS
-- ---------------------------------------------------------------------------
alter table public.businesses enable row level security;
alter table public.business_members enable row level security;
alter table public.business_hours enable row level security;

-- businesses --------------------------------------------------------------
create policy "Los negocios aprobados son públicos"
  on public.businesses for select
  to anon, authenticated
  using (status = 'approved');

create policy "El equipo ve su negocio en cualquier estado"
  on public.businesses for select
  to authenticated
  using (private.is_business_member(id));

create policy "Los administradores ven todos los negocios"
  on public.businesses for select
  to authenticated
  using (private.is_platform_admin());

create policy "Cualquier usuario puede registrar un negocio"
  on public.businesses for insert
  to authenticated
  with check (created_by = (select auth.uid()));

-- Editar los datos del negocio es cosa de propietarios y gerentes. El rol
-- editor existe para el contenido (productos, publicaciones) de fases futuras.
create policy "Propietarios y gerentes editan el negocio"
  on public.businesses for update
  to authenticated
  using (private.has_business_role(id, array['owner', 'manager']::public.business_role[]))
  with check (private.has_business_role(id, array['owner', 'manager']::public.business_role[]));

-- Sin política de DELETE: un negocio se suspende, no se borra. Conservar la
-- fila mantiene la integridad de productos, publicaciones y analítica.

-- business_members ---------------------------------------------------------
create policy "El equipo se ve a sí mismo"
  on public.business_members for select
  to authenticated
  using (private.is_business_member(business_id));

create policy "Los propietarios gestionan el equipo"
  on public.business_members for all
  to authenticated
  using (private.has_business_role(business_id, array['owner']::public.business_role[]))
  with check (private.has_business_role(business_id, array['owner']::public.business_role[]));

-- business_hours -----------------------------------------------------------
-- La visibilidad se delega en businesses: la subconsulta pasa por las
-- políticas de esa tabla, así que no hay dos reglas que puedan divergir.
create policy "Los horarios siguen la visibilidad del negocio"
  on public.business_hours for select
  to anon, authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id));

create policy "El equipo gestiona los horarios"
  on public.business_hours for all
  to authenticated
  using (private.is_business_member(business_id))
  with check (private.is_business_member(business_id));
