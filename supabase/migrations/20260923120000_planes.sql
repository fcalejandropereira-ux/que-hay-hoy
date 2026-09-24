-- ===========================================================================
-- Fase 9 — Planes: Gratis y Pro
--
-- El cobro es manual en esta primera tanda: el negocio paga fuera de la web y
-- la administración registra el periodo pagado. La pasarela vendrá después y
-- escribirá en la misma tabla, así que nada de lo que hay aquí depende de
-- cómo llegó el dinero.
--
-- Decisiones que se materializan aquí (ADR 0025):
--
--   · El plan no es una columna de `businesses`, es un historial de periodos
--     pagados. "¿Es Pro?" es "¿hay un periodo en vigor ahora mismo?". Así un
--     plan caduca solo, sin tarea programada, y cada pago queda escrito.
--   · Los límites los aplica la base de datos, con triggers. Un límite que
--     solo vive en el formulario lo salta cualquiera con la clave publicable.
--   · Bajar de plan no borra ni oculta nada. Lo que ya estaba publicado sigue
--     publicado; lo que se impide es añadir más mientras se esté por encima.
--   · Los números del plan gratuito viven en una sola función. La aplicación
--     los lee de la base de datos, no los repite.
-- ===========================================================================

create type public.business_plan as enum ('free', 'pro');

create type public.payment_method as enum (
  'transfer',  -- transferencia bancaria
  'cash',      -- efectivo
  'other'      -- cualquier otro medio; se explica en la nota
);

-- ---------------------------------------------------------------------------
-- subscriptions — un periodo pagado por fila
--
-- Un pago no se borra ni se edita: si se registró por error se anula, con
-- motivo, y la fila se queda. Es un libro de caja, no un estado.
-- ---------------------------------------------------------------------------
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,

  plan public.business_plan not null default 'pro',
  starts_at timestamptz not null,
  ends_at timestamptz not null,

  amount numeric(10, 2) not null,
  payment_method public.payment_method not null,
  note text,

  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),

  voided_at timestamptz,
  voided_by uuid references auth.users (id) on delete set null,
  void_note text,

  -- El plan gratuito es la ausencia de periodo, no un periodo.
  constraint subscriptions_solo_de_pago check (plan <> 'free'),
  constraint subscriptions_vigencia check (ends_at > starts_at),
  constraint subscriptions_importe check (amount >= 0),
  constraint subscriptions_note_longitud
    check (note is null or char_length(note) <= 300),
  -- Anular exige motivo, y un motivo sin anulación no significa nada.
  constraint subscriptions_anulacion_coherente
    check ((voided_at is null) = (void_note is null))
);

comment on table public.subscriptions is
  'Periodos pagados del plan Pro. Un negocio es Pro mientras tenga un periodo no anulado que cubra el momento actual.';
comment on column public.subscriptions.amount is
  'Importe cobrado, en dolares estadounidenses.';

create index subscriptions_business_vigencia_idx
  on public.subscriptions (business_id, ends_at desc)
  where voided_at is null;
create index subscriptions_created_by_idx on public.subscriptions (created_by);
create index subscriptions_voided_by_idx on public.subscriptions (voided_by);

-- Nadie escribe aquí por la API: solo las funciones `admin_*` de más abajo.
revoke insert, update, delete on public.subscriptions from anon, authenticated;

alter table public.subscriptions enable row level security;

create policy "El equipo y la administración ven los pagos"
  on public.subscriptions for select
  to authenticated
  using (
    private.is_business_member(business_id)
    or (select private.is_platform_admin())
  );

-- ---------------------------------------------------------------------------
-- El plan en vigor, en un solo sitio
-- ---------------------------------------------------------------------------
create or replace function private.business_plan(p_business_id uuid)
returns public.business_plan
language sql
stable
security definer
set search_path = ''
as $$
  select case when exists (
    select 1
    from public.subscriptions s
    where s.business_id = p_business_id
      and s.voided_at is null
      and s.starts_at <= now()
      and s.ends_at > now()
  ) then 'pro'::public.business_plan
  else 'free'::public.business_plan
  end;
$$;

comment on function private.business_plan is
  'Plan en vigor de un negocio: pro si hay un periodo no anulado que cubra ahora, free en cualquier otro caso.';

-- Los límites del plan gratuito. Null significa sin límite. Es el único sitio
-- donde están escritos: los triggers y la pantalla del negocio leen de aquí.
create or replace function private.plan_limit(
  p_plan public.business_plan,
  p_resource text
)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when p_plan = 'pro' then null
    else case p_resource
      when 'posts' then 3            -- publicaciones vigentes a la vez
      when 'promotions' then 1       -- de ellas, promociones
      when 'products' then 10        -- productos en el catálogo
      when 'audience_days' then 7    -- días de audiencia que se pueden mirar
    end
  end;
$$;

-- Qué cuenta como "vigente": publicada, sin terminar y no retirada. Lo
-- programado para más adelante cuenta, porque va a ocupar su sitio igual.
create or replace function private.post_is_live(
  p_status public.post_status,
  p_ends_at timestamptz,
  p_is_hidden boolean
)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_status = 'published'
     and (p_ends_at is null or p_ends_at > now())
     and not p_is_hidden;
$$;

create or replace function private.plan_usage(p_business_id uuid)
returns table (posts integer, promotions integer, products integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*)::integer from public.posts p
      where p.business_id = p_business_id
        and private.post_is_live(p.status, p.ends_at, p.is_hidden)),
    (select count(*)::integer from public.posts p
      where p.business_id = p_business_id
        and p.type = 'promotion'
        and private.post_is_live(p.status, p.ends_at, p.is_hidden)),
    (select count(*)::integer from public.products pr
      where pr.business_id = p_business_id);
$$;

revoke execute on function private.business_plan(uuid) from public, anon;
revoke execute on function private.plan_limit(public.business_plan, text) from public, anon;
revoke execute on function private.post_is_live(public.post_status, timestamptz, boolean) from public, anon;
revoke execute on function private.plan_usage(uuid) from public, anon;
grant execute on function private.business_plan(uuid) to authenticated;
grant execute on function private.plan_limit(public.business_plan, text) to authenticated;
grant execute on function private.post_is_live(public.post_status, timestamptz, boolean) to authenticated;
grant execute on function private.plan_usage(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Aplicar los límites
--
-- El error lleva un SQLSTATE propio, QH402, y en HINT el recurso agotado. La
-- aplicación traduce el par a un mensaje que explique qué hacer.
--
-- El candado consultivo por negocio evita que dos altas simultáneas vean las
-- dos "2 de 3" y acaben en 4 de 3.
-- ---------------------------------------------------------------------------
create or replace function public.enforce_post_plan_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan public.business_plan;
  v_antes_vigente boolean := false;
  v_era_promocion boolean := false;
  v_usados integer;
  v_limite integer;
begin
  if not private.post_is_live(new.status, new.ends_at, new.is_hidden) then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    -- Restituir una publicación retirada es una decisión de la administración,
    -- no del negocio: no se le cobra el hueco.
    if old.is_hidden and not new.is_hidden then
      return new;
    end if;

    v_antes_vigente := private.post_is_live(old.status, old.ends_at, old.is_hidden);
    v_era_promocion := v_antes_vigente and old.type = 'promotion';

    -- Editar algo que ya ocupaba su sitio no pide sitio nuevo. Es lo que deja
    -- a un negocio que bajó de plan seguir corrigiendo lo que ya tenía.
    if v_antes_vigente and (new.type <> 'promotion' or v_era_promocion) then
      return new;
    end if;
  end if;

  v_plan := private.business_plan(new.business_id);
  if v_plan = 'pro' then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('plan:' || new.business_id::text, 0));

  if not v_antes_vigente then
    v_limite := private.plan_limit(v_plan, 'posts');

    select count(*) into v_usados
      from public.posts p
     where p.business_id = new.business_id
       and p.id <> new.id
       and private.post_is_live(p.status, p.ends_at, p.is_hidden);

    if v_usados >= v_limite then
      raise exception 'El plan Gratis admite % publicaciones vigentes a la vez', v_limite
        using errcode = 'QH402', hint = 'posts';
    end if;
  end if;

  if new.type = 'promotion' and not v_era_promocion then
    v_limite := private.plan_limit(v_plan, 'promotions');

    select count(*) into v_usados
      from public.posts p
     where p.business_id = new.business_id
       and p.id <> new.id
       and p.type = 'promotion'
       and private.post_is_live(p.status, p.ends_at, p.is_hidden);

    if v_usados >= v_limite then
      raise exception 'El plan Gratis admite % promoción vigente a la vez', v_limite
        using errcode = 'QH402', hint = 'promotions';
    end if;
  end if;

  return new;
end;
$$;

create trigger posts_limites_del_plan
  before insert or update on public.posts
  for each row execute function public.enforce_post_plan_limits();

revoke execute on function public.enforce_post_plan_limits() from public, anon, authenticated;

create or replace function public.enforce_product_plan_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan public.business_plan := private.business_plan(new.business_id);
  v_limite integer := private.plan_limit(v_plan, 'products');
  v_usados integer;
begin
  if v_limite is null then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('plan:' || new.business_id::text, 0));

  select count(*) into v_usados
    from public.products pr
   where pr.business_id = new.business_id;

  if v_usados >= v_limite then
    raise exception 'El plan Gratis admite % productos en el catálogo', v_limite
      using errcode = 'QH402', hint = 'products';
  end if;

  return new;
end;
$$;

create trigger products_limites_del_plan
  before insert on public.products
  for each row execute function public.enforce_product_plan_limits();

revoke execute on function public.enforce_product_plan_limits() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Lo que ve el negocio: su plan, sus límites y cuánto lleva usado
--
-- SECURITY INVOKER, como toda función expuesta. Los recuentos los hace un
-- ayudante interno para que salgan idénticos a los que aplica el trigger.
-- ---------------------------------------------------------------------------
create or replace function public.business_plan_status(p_business_id uuid)
returns table (
  plan public.business_plan,
  pro_until timestamptz,
  posts_used integer,
  posts_limit integer,
  promotions_used integer,
  promotions_limit integer,
  products_used integer,
  products_limit integer,
  audience_days_limit integer
)
language plpgsql
stable
set search_path = ''
as $$
declare
  v_plan public.business_plan;
begin
  if not (private.is_business_member(p_business_id) or private.is_platform_admin()) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  v_plan := private.business_plan(p_business_id);

  return query
  select
    v_plan,
    -- Solo con el plan en vigor: tras anular un periodo puede quedar otro en
    -- el futuro, y una fecha junto a "Gratis" se leería como "Pro hasta".
    case when v_plan = 'pro' then
      (select max(s.ends_at) from public.subscriptions s
        where s.business_id = p_business_id
          and s.voided_at is null
          and s.ends_at > now())
    end,
    u.posts,
    private.plan_limit(v_plan, 'posts'),
    u.promotions,
    private.plan_limit(v_plan, 'promotions'),
    u.products,
    private.plan_limit(v_plan, 'products'),
    private.plan_limit(v_plan, 'audience_days')
  from private.plan_usage(p_business_id) u;
end;
$$;

revoke execute on function public.business_plan_status(uuid) from public, anon;
grant execute on function public.business_plan_status(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- La audiencia según el plan
--
-- Se reescriben las tres funciones de la Fase 6 sin tocar su contrato. Lo
-- único nuevo es la segunda comprobación: el plan Gratis ve los totales de
-- los últimos 7 días, y la serie diaria y el desglose son de Pro.
-- ---------------------------------------------------------------------------
create or replace function private.require_audience_pro(p_business_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if private.business_plan(p_business_id) <> 'pro' then
    raise exception 'Esta parte de la audiencia es del plan Pro'
      using errcode = 'QH402', hint = 'audience';
  end if;
end;
$$;

revoke execute on function private.require_audience_pro(uuid) from public, anon;
grant execute on function private.require_audience_pro(uuid) to authenticated;

create or replace function public.business_audience_totals(
  p_business_id uuid,
  p_days integer default 30
)
returns table (
  personas integer,
  contactos integer,
  personas_previas integer,
  contactos_previos integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_dias integer;
  v_desde timestamptz;
  v_desde_previo timestamptz;
begin
  if not private.can_read_audience(p_business_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  -- El plan Gratis no da error por pedir 30 días: recibe los 7 que tiene. Una
  -- pantalla antigua o un enlace guardado siguen funcionando.
  v_dias := least(
    greatest(coalesce(p_days, 30), 1),
    coalesce(
      private.plan_limit(private.business_plan(p_business_id), 'audience_days'),
      365
    )
  );
  v_desde := now() - make_interval(days => v_dias);
  v_desde_previo := now() - make_interval(days => v_dias * 2);

  return query
  with eventos as (
    select e.type, e.session_id, e.occurred_at
    from public.analytics_events e
    where e.business_id = p_business_id
      and e.occurred_at >= v_desde_previo
      -- El propio equipo no es audiencia. Un negocio que revisa su perfil
      -- cinco veces al día se estaría contando a sí mismo.
      and (
        e.user_id is null
        or not exists (
          select 1 from public.business_members bm
          where bm.business_id = p_business_id and bm.user_id = e.user_id
        )
      )
  )
  select
    count(distinct session_id) filter (
      where type = 'business_view' and occurred_at >= v_desde)::integer,
    count(distinct session_id) filter (
      where type = 'contact_click' and occurred_at >= v_desde)::integer,
    count(distinct session_id) filter (
      where type = 'business_view' and occurred_at < v_desde)::integer,
    count(distinct session_id) filter (
      where type = 'contact_click' and occurred_at < v_desde)::integer
  from eventos;
end;
$$;

create or replace function public.business_audience_daily(
  p_business_id uuid,
  p_days integer default 30
)
returns table (dia date, personas integer, contactos integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_dias integer := least(greatest(coalesce(p_days, 30), 1), 365);
  v_hoy date := (now() at time zone 'America/El_Salvador')::date;
begin
  if not private.can_read_audience(p_business_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  perform private.require_audience_pro(p_business_id);

  return query
  with dias as (
    select generate_series(v_hoy - (v_dias - 1), v_hoy, interval '1 day')::date as dia
  ),
  eventos as (
    select
      (e.occurred_at at time zone 'America/El_Salvador')::date as dia,
      e.type,
      e.session_id
    from public.analytics_events e
    where e.business_id = p_business_id
      and e.occurred_at >= now() - make_interval(days => v_dias)
      and (
        e.user_id is null
        or not exists (
          select 1 from public.business_members bm
          where bm.business_id = p_business_id and bm.user_id = e.user_id
        )
      )
  )
  select
    d.dia,
    count(distinct ev.session_id) filter (where ev.type = 'business_view')::integer,
    count(distinct ev.session_id) filter (where ev.type = 'contact_click')::integer
  from dias d
  left join eventos ev on ev.dia = d.dia
  group by d.dia
  order by d.dia;
end;
$$;

create or replace function public.business_contact_methods(
  p_business_id uuid,
  p_days integer default 30
)
returns table (metodo public.contact_method, personas integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_dias integer := least(greatest(coalesce(p_days, 30), 1), 365);
begin
  if not private.can_read_audience(p_business_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  perform private.require_audience_pro(p_business_id);

  return query
  select e.contact_method, count(distinct e.session_id)::integer
  from public.analytics_events e
  where e.business_id = p_business_id
    and e.type = 'contact_click'
    and e.occurred_at >= now() - make_interval(days => v_dias)
    and (
      e.user_id is null
      or not exists (
        select 1 from public.business_members bm
        where bm.business_id = p_business_id and bm.user_id = e.user_id
      )
    )
  group by e.contact_method
  order by 2 desc;
end;
$$;

-- ---------------------------------------------------------------------------
-- Registrar un pago
--
-- El periodo empieza donde acaba el que está en vigor, o ahora si no hay
-- ninguno: renovar antes de tiempo no hace perder los días que quedaban.
-- ---------------------------------------------------------------------------
create or replace function public.admin_add_subscription(
  p_business_id uuid,
  p_months integer,
  p_amount numeric,
  p_payment_method public.payment_method,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_desde timestamptz;
  v_id uuid;
begin
  v_admin := private.require_platform_admin();

  if p_months is null or p_months not between 1 and 12 then
    raise exception 'Se registran entre 1 y 12 meses' using errcode = '23514';
  end if;

  if p_amount is null or p_amount < 0 then
    raise exception 'El importe no es válido' using errcode = '23514';
  end if;

  if not exists (select 1 from public.businesses b where b.id = p_business_id) then
    raise exception 'El negocio no existe' using errcode = 'P0002';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('plan:' || p_business_id::text, 0));

  select greatest(now(), coalesce(max(s.ends_at), now())) into v_desde
    from public.subscriptions s
   where s.business_id = p_business_id
     and s.voided_at is null;

  insert into public.subscriptions
    (business_id, plan, starts_at, ends_at, amount, payment_method, note, created_by)
  values (
    p_business_id,
    'pro',
    v_desde,
    v_desde + make_interval(months => p_months),
    p_amount,
    p_payment_method,
    v_note,
    v_admin
  )
  returning id into v_id;

  return v_id;
end;
$$;

comment on function public.admin_add_subscription is
  'Registra un periodo pagado del plan Pro a continuacion del vigente. Solo administradores.';

-- ---------------------------------------------------------------------------
-- Anular un pago
--
-- Para errores al registrar, no para bajar de plan a alguien a mitad de mes:
-- anular exige motivo y deja la fila a la vista del negocio.
-- ---------------------------------------------------------------------------
create or replace function public.admin_void_subscription(
  p_subscription_id uuid,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  v_admin := private.require_platform_admin();

  if v_note is null then
    raise exception 'Anular un pago exige un motivo' using errcode = '23514';
  end if;

  update public.subscriptions
     set voided_at = now(),
         voided_by = v_admin,
         void_note = v_note
   where id = p_subscription_id
     and voided_at is null;

  if not found then
    raise exception 'El pago no existe o ya estaba anulado' using errcode = 'P0002';
  end if;
end;
$$;

comment on function public.admin_void_subscription is
  'Anula un periodo pagado registrado por error. Solo administradores.';

revoke execute on function
  public.admin_add_subscription(uuid, integer, numeric, public.payment_method, text),
  public.admin_void_subscription(uuid, text)
  from public, anon;

grant execute on function
  public.admin_add_subscription(uuid, integer, numeric, public.payment_method, text),
  public.admin_void_subscription(uuid, text)
  to authenticated;
