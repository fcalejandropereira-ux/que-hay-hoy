-- ===========================================================================
-- Fase 4 — Categorías de producto
--
-- Estaba prevista para la Fase 3 y se aplazó a propósito: una tabla de unión
-- que nadie escribe ni lee es peso muerto. Llega ahora porque el
-- descubrimiento la necesita: hasta hoy un producto solo podía encontrarse por
-- la categoría de su negocio, y eso es falso en cuanto un supermercado vende
-- pan, medicinas y ferretería.
--
-- Se reutiliza `categories` en lugar de crear un catálogo aparte: son las
-- mismas palabras que usa la gente para buscar, y mantener dos árboles
-- paralelos garantiza que acaben divergiendo.
-- ===========================================================================

create table public.product_categories (
  product_id uuid not null references public.products (id) on delete cascade,
  -- `restrict` y no `cascade`: borrar una categoría no debe vaciar en silencio
  -- la clasificación de los productos que la usaban.
  category_id uuid not null references public.categories (id) on delete restrict,
  created_at timestamptz not null default now(),

  primary key (product_id, category_id)
);

comment on table public.product_categories is
  'Categorias de un producto, independientes de la categoria de su negocio. Un producto puede estar en varias.';

-- La clave primaria ya indexa (product_id, category_id). Este índice sirve a
-- la consulta contraria, que es la del descubrimiento: qué productos hay en
-- una categoría.
create index product_categories_category_id_idx
  on public.product_categories (category_id);

-- ---------------------------------------------------------------------------
-- Tope de categorías por producto
--
-- Marcar un producto en las 18 categorías sería la forma más barata de
-- aparecer en todas partes. No es un problema de permisos — el negocio es
-- dueño de su producto — sino de calidad del descubrimiento, y por eso se
-- resuelve en la base de datos y no en el formulario: un límite que solo vive
-- en la interfaz no es un límite.
-- ---------------------------------------------------------------------------
create or replace function public.limit_product_categories()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (
    select count(*) from public.product_categories pc
    where pc.product_id = new.product_id
  ) >= 3 then
    raise exception 'Un producto no puede estar en mas de 3 categorias'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger product_categories_limite
  before insert on public.product_categories
  for each row execute function public.limit_product_categories();

revoke execute on function public.limit_product_categories() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Políticas
--
-- La visibilidad se delega en `products`, que a su vez la delega en
-- `businesses`. Tres tablas y una sola definición de "esto es público".
--
-- No hay política de UPDATE y es deliberado: una fila de esta tabla no tiene
-- nada que actualizar. Reclasificar un producto es borrar filas y crear otras,
-- y sin política RLS la tabla no admite updates de nadie.
-- ---------------------------------------------------------------------------
alter table public.product_categories enable row level security;

create policy "Las categorías de producto siguen la visibilidad del producto"
  on public.product_categories for select
  to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));

create policy "El equipo clasifica sus productos"
  on public.product_categories for insert
  to authenticated
  with check (
    exists (
      select 1 from public.products p
      where p.id = product_id
        and private.is_business_member(p.business_id)
    )
  );

create policy "El equipo reclasifica sus productos"
  on public.product_categories for delete
  to authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id
        and private.is_business_member(p.business_id)
    )
  );
