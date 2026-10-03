-- Los límites del plan Gratis, para la página pública de planes
-- (/para-negocios, ADR 0033).
--
-- private.plan_limit() sigue siendo el único sitio donde están escritos
-- (ADR 0025). Un visitante sin cuenta no puede ejecutarla, y abrirle el
-- esquema private para esto sería dar más de lo que hace falta. Esta función
-- devuelve solo los cuatro números del plan Gratis: SECURITY DEFINER sin
-- autorización porque no hay nada que autorizar, son los precios del
-- escaparate. Sin parámetros, sin SQL dinámico y sin tocar ninguna tabla.
create function public.free_plan_limits()
returns table (
  posts integer,
  promotions integer,
  products integer,
  audience_days integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    private.plan_limit('free', 'posts'),
    private.plan_limit('free', 'promotions'),
    private.plan_limit('free', 'products'),
    private.plan_limit('free', 'audience_days');
$$;

comment on function public.free_plan_limits() is
  'Los límites del plan Gratis para la página pública de planes. Lee private.plan_limit(), el único sitio donde están escritos (ADR 0025, 0033).';

revoke execute on function public.free_plan_limits() from public;
grant execute on function public.free_plan_limits() to anon, authenticated;
