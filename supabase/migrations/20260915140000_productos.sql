-- ===========================================================================
-- Fase 3 — Productos
--
-- Un producto es catálogo permanente del negocio. Una promoción es contenido
-- temporal que puede referirse a un producto. Son entidades distintas y no se
-- mezclan (ADR 0004).
--
-- Decisiones de esta fase:
--   · precio e imagen son opcionales. Muchos negocios ofrecen servicios con
--     precio a consultar; exigirlo haría que se inventen cifras o no publiquen.
--   · el orden es por destacados y fecha, no manual: reordenar a mano pide una
--     interfaz de arrastrar y soltar que hoy no se justifica.
--   · la moneda es implícita en dólares. El Salvador usa USD y la expansión a
--     otras monedas no está en el horizonte del producto.
-- ===========================================================================

create table public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,

  name text not null,
  description text,
  price numeric(10, 2),
  previous_price numeric(10, 2),
  image_url text,

  is_available boolean not null default true,
  is_featured boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint products_name_longitud check (char_length(name) between 2 and 100),
  constraint products_description_longitud
    check (description is null or char_length(description) <= 600),
  constraint products_price_positivo
    check (price is null or price >= 0),
  constraint products_previous_price_positivo
    check (previous_price is null or previous_price >= 0),
  -- Un precio anterior que no sea mayor que el actual no es un descuento: o es
  -- un error de captura o es publicidad engañosa.
  constraint products_previous_price_mayor
    check (
      previous_price is null
      or price is null
      or previous_price > price
    )
);

comment on table public.products is
  'Catalogo permanente del negocio. Las promociones son contenido temporal y viven en posts.';
comment on column public.products.previous_price is
  'Precio tachado. Debe ser mayor que price: si no, no es un descuento.';

create index products_business_id_idx
  on public.products (business_id, is_featured desc, created_at desc);
create index products_disponibles_idx
  on public.products (business_id) where is_available;

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

alter table public.products enable row level security;

-- La visibilidad se delega en businesses: la subconsulta pasa por las
-- políticas de esa tabla, así que un producto se ve exactamente cuando se ve
-- su negocio. Una sola regla, sin duplicar la lógica de estados.
create policy "Los productos siguen la visibilidad del negocio"
  on public.products for select
  to anon, authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id));

-- Los productos son contenido: cualquier miembro del equipo los gestiona,
-- incluido el rol editor. Editar los datos del negocio sigue siendo cosa de
-- propietarios y gerentes.
create policy "El equipo crea productos"
  on public.products for insert
  to authenticated
  with check (private.is_business_member(business_id));

create policy "El equipo edita productos"
  on public.products for update
  to authenticated
  using (private.is_business_member(business_id))
  with check (private.is_business_member(business_id));

create policy "El equipo borra productos"
  on public.products for delete
  to authenticated
  using (private.is_business_member(business_id));
