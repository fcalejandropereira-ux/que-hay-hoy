-- ===========================================================================
-- Fase 3 — Publicaciones
--
-- Tabla central de contenido (ADR 0004). Un solo sitio al que apuntarán el
-- feed, los guardados, los reportes y la analítica, en lugar de una tabla por
-- tipo de publicación.
--
-- El enum incluye los cuatro tipos desde el principio aunque esta fase solo
-- construya la interfaz de 'announcement' y 'product': añadir un valor a un
-- enum más adelante es una migración, pero cambiar de una tabla por tipo a
-- una tabla central sería rehacer el feed entero.
--
-- La temporalidad no es un añadido: starts_at y ends_at existen desde la
-- primera versión. El concepto SOLO HOY de la Fase 5 será una consulta sobre
-- estas columnas, no una tabla nueva.
-- ===========================================================================

create type public.post_type as enum (
  'promotion',     -- Fase 5
  'product',       -- destacar un producto del catálogo
  'announcement',  -- novedad o aviso
  'event'          -- Fase 5
);

create type public.post_status as enum ('draft', 'published', 'archived');

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,

  type public.post_type not null default 'announcement',
  title text not null,
  body text,
  image_url text,

  -- Publicación que destaca un producto del catálogo. Si el producto se borra,
  -- la publicación sobrevive sin referencia en lugar de desaparecer.
  product_id uuid references public.products (id) on delete set null,

  starts_at timestamptz not null default now(),
  ends_at timestamptz,

  status public.post_status not null default 'published',

  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint posts_title_longitud check (char_length(title) between 3 and 120),
  constraint posts_body_longitud
    check (body is null or char_length(body) <= 1000),
  constraint posts_vigencia check (ends_at is null or ends_at > starts_at),
  -- Una publicación de tipo product debe decir qué producto destaca.
  constraint posts_producto_coherente
    check (type <> 'product' or product_id is not null)
);

comment on table public.posts is
  'Tabla central de publicaciones. El tipo distingue novedad, producto destacado, promocion o evento.';
comment on column public.posts.ends_at is
  'Momento en que la publicacion deja de estar vigente. Null significa sin caducidad.';

-- Índice pensado para la consulta que más se repetirá: las publicaciones
-- vigentes de un negocio, de la más reciente a la más antigua.
create index posts_business_vigencia_idx
  on public.posts (business_id, status, starts_at desc);
create index posts_vigentes_idx
  on public.posts (starts_at desc) where status = 'published';
create index posts_product_id_idx on public.posts (product_id);

create trigger posts_set_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

create or replace function public.set_post_defaults()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.created_by := coalesce(new.created_by, (select auth.uid()));
  return new;
end;
$$;

create trigger posts_set_defaults
  before insert on public.posts
  for each row execute function public.set_post_defaults();

revoke execute on function public.set_post_defaults() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Políticas
--
-- Una publicación es pública cuando su negocio lo es, está publicada y está
-- vigente. El equipo ve además sus borradores, lo programado y lo caducado.
-- ---------------------------------------------------------------------------
alter table public.posts enable row level security;

create policy "Las publicaciones vigentes son públicas"
  on public.posts for select
  to anon
  using (
    status = 'published'
    and starts_at <= now()
    and (ends_at is null or ends_at > now())
    and exists (select 1 from public.businesses b where b.id = business_id)
  );

create policy "Visibilidad de publicaciones para usuarios con sesión"
  on public.posts for select
  to authenticated
  using (
    (
      status = 'published'
      and starts_at <= now()
      and (ends_at is null or ends_at > now())
      and exists (select 1 from public.businesses b where b.id = business_id)
    )
    or private.is_business_member(business_id)
  );

create policy "El equipo crea publicaciones"
  on public.posts for insert
  to authenticated
  with check (private.is_business_member(business_id));

create policy "El equipo edita publicaciones"
  on public.posts for update
  to authenticated
  using (private.is_business_member(business_id))
  with check (private.is_business_member(business_id));

create policy "El equipo borra publicaciones"
  on public.posts for delete
  to authenticated
  using (private.is_business_member(business_id));
