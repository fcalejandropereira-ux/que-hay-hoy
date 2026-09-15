-- ===========================================================================
-- Fase 6 — Métricas agregadas de un negocio
--
-- La tabla `analytics_events` no tiene política de SELECT, y no la va a tener:
-- el requisito de privacidad del producto es que la audiencia se exponga
-- **siempre agregada, nunca la fila individual**. RLS decide qué filas se
-- leen, y no sabe agregar.
--
-- Por eso estas funciones son SECURITY DEFINER, que es la excepción explícita
-- a la regla del proyecto. Lo que las hace seguras no es RLS sino tres cosas,
-- y las tres tienen que seguir siendo ciertas si alguien las toca:
--
--   1. Comprueban la autorización EN LA PRIMERA LÍNEA y abortan si falla.
--   2. Devuelven exclusivamente agregados. Ninguna devuelve una fila de
--      eventos, ni un user_id, ni un session_id.
--   3. No construyen SQL dinámico. La consulta es fija; lo único que llega de
--      fuera es un uuid y un número de días, que además se acota.
--
-- Ver ADR 0019.
-- ===========================================================================

-- Quién puede ver la audiencia de un negocio: su equipo y los administradores
-- de la plataforma. Aparte para que las tres funciones no puedan divergir.
create or replace function private.can_read_audience(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_business_member(p_business_id)
      or private.is_platform_admin();
$$;

revoke execute on function private.can_read_audience(uuid) from public, anon;
grant execute on function private.can_read_audience(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Totales del periodo, con el periodo anterior para comparar
--
-- Se cuentan PERSONAS (`count(distinct session_id)`), no visitas. Es la
-- decisión que hace que el número sea honesto: quien recarga diez veces cuenta
-- una, y quien quisiera inflarlo tendría que rotar la cookie en cada visita.
-- Un contador de visitas a secas habría sido vanidad y además inflable.
-- ---------------------------------------------------------------------------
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
  v_dias integer := least(greatest(coalesce(p_days, 30), 1), 365);
  v_desde timestamptz := now() - make_interval(days => v_dias);
  v_desde_previo timestamptz := now() - make_interval(days => v_dias * 2);
begin
  if not private.can_read_audience(p_business_id) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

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

revoke execute on function public.business_audience_totals(uuid, integer) from public, anon;
grant execute on function public.business_audience_totals(uuid, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- Serie diaria
--
-- El día es el de la ciudad, no el de UTC, por la misma razón que SOLO HOY
-- (ADR 0018): a las 23:30 en San Miguel ya es mañana en UTC, y una visita de
-- esa hora se contaría en el día equivocado.
--
-- La zona está escrita a fuego aquí. Es el mismo precio que se paga en
-- `site.ts`, y la Fase 12 tendrá que sustituir ambas por un dato de la ciudad.
--
-- `generate_series` rellena los días sin visitas: una gráfica con huecos se
-- lee como "no hay datos" en vez de como "ese día no vino nadie".
-- ---------------------------------------------------------------------------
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

revoke execute on function public.business_audience_daily(uuid, integer) from public, anon;
grant execute on function public.business_audience_daily(uuid, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- Desglose por método de contacto
-- ---------------------------------------------------------------------------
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

revoke execute on function public.business_contact_methods(uuid, integer) from public, anon;
grant execute on function public.business_contact_methods(uuid, integer) to authenticated;
