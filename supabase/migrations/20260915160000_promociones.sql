-- ===========================================================================
-- Fase 5 — Promociones
--
-- Tabla satélite de `posts`, como estaba previsto en el ADR 0004: los campos
-- comunes — título, texto, imagen, vigencia, estado — ya están en posts, y
-- aquí va solo lo que distingue a una promoción: el descuento, las condiciones
-- y el cupo.
--
-- No es una tabla paralela a posts. Una promoción ES una publicación, y por
-- eso aparece en el mismo feed, se busca igual y caduca igual que las demás
-- sin escribir una línea nueva de código.
-- ===========================================================================

-- La clave ajena compuesta de más abajo necesita un índice único que la
-- respalde. `id` ya es clave primaria, así que esto no restringe nada nuevo:
-- solo le da a PostgreSQL el índice que exige para poder referenciar el par.
alter table public.posts add constraint posts_id_type_unico unique (id, type);

create type public.discount_type as enum (
  'percentage',  -- 20% de descuento
  'fixed',       -- 2 dolares menos
  'price',       -- precio promocional: ahora 5.00
  'freebie',     -- 2x1, regalo, cortesia
  'other'        -- la promocion se explica en el texto
);

create table public.promotions (
  post_id uuid primary key references public.posts (id) on delete cascade,

  -- No la decide el negocio: es maquinaria de integridad. Solo puede valer
  -- 'promotion' y forma parte de la clave ajena compuesta del final.
  post_type public.post_type not null default 'promotion',

  discount_type public.discount_type not null default 'other',
  discount_value numeric(10, 2),
  promo_price numeric(10, 2),

  conditions text,
  code text,
  -- Unidades declaradas por el negocio. Null = sin límite. No hay contador de
  -- canjes: canjear necesita un flujo que no existe todavía, y una columna
  -- que nadie incrementa miente peor que no tenerla.
  stock integer,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint promotions_solo_promociones check (post_type = 'promotion'),
  constraint promotions_stock_positivo check (stock is null or stock >= 0),
  constraint promotions_code_longitud
    check (code is null or char_length(code) between 2 and 24),
  constraint promotions_conditions_longitud
    check (conditions is null or char_length(conditions) <= 300),

  -- Cada tipo de descuento exige su dato y prohíbe el del otro.
  --
  -- El `is not null` de cada rama no es redundante: un CHECK que evalúa a
  -- NULL **pasa**, así que sin él una promoción de tipo 'percentage' con el
  -- porcentaje vacío se publicaría igual y la tarjeta diría "-null%".
  -- Comprobado antes de escribir esto.
  constraint promotions_valor_coherente check (
    case discount_type
      when 'percentage' then
        discount_value is not null
        and discount_value between 1 and 99
        and promo_price is null
      when 'fixed' then
        discount_value is not null
        and discount_value > 0
        and promo_price is null
      when 'price' then
        promo_price is not null
        and promo_price >= 0
        and discount_value is null
      else
        discount_value is null and promo_price is null
    end
  ),

  -- Garantiza tres cosas a la vez, y ninguna hay que comprobarla en la
  -- aplicación:
  --   · la publicación existe,
  --   · es de tipo 'promotion',
  --   · y no se le puede cambiar el tipo mientras tenga esta fila.
  -- Un trigger habría necesitado dos: uno aquí y otro sobre posts. El segundo
  -- es justo el que se olvida.
  foreign key (post_id, post_type)
    references public.posts (id, type) on delete cascade
);

comment on table public.promotions is
  'Datos propios de una promocion. Los campos comunes viven en posts; esta tabla solo puede tener filas de publicaciones de tipo promotion.';
comment on column public.promotions.post_type is
  'Maquinaria de integridad, no un dato del negocio. Fijada a promotion y parte de la clave ajena compuesta.';
comment on column public.promotions.stock is
  'Unidades declaradas por el negocio. Null = sin limite. No hay contador de canjes: el canje es de una fase posterior.';

create trigger promotions_set_updated_at
  before update on public.promotions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Políticas
--
-- La visibilidad se delega en `posts`, que a su vez la delega en
-- `businesses`. Una promoción se ve exactamente cuando se ve su publicación:
-- si está en borrador, programada o caducada, sus condiciones tampoco se ven.
-- ---------------------------------------------------------------------------
alter table public.promotions enable row level security;

create policy "Las promociones siguen la visibilidad de su publicación"
  on public.promotions for select
  to anon, authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));

create policy "El equipo crea promociones"
  on public.promotions for insert
  to authenticated
  with check (
    exists (
      select 1 from public.posts p
      where p.id = post_id and private.is_business_member(p.business_id)
    )
  );

create policy "El equipo edita promociones"
  on public.promotions for update
  to authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = post_id and private.is_business_member(p.business_id)
    )
  )
  with check (
    exists (
      select 1 from public.posts p
      where p.id = post_id and private.is_business_member(p.business_id)
    )
  );

create policy "El equipo borra promociones"
  on public.promotions for delete
  to authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = post_id and private.is_business_member(p.business_id)
    )
  );

-- `post_type` no se escribe desde la aplicación: se retira el privilegio sobre
-- esa columna, igual que con los campos de moderación de businesses
-- (ADR 0012). El default la rellena.
revoke insert, update on public.promotions from anon, authenticated;
grant insert (post_id, discount_type, discount_value, promo_price, conditions, code, stock)
  on public.promotions to authenticated;
grant update (discount_type, discount_value, promo_price, conditions, code, stock)
  on public.promotions to authenticated;
