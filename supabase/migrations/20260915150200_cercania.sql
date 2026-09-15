-- ===========================================================================
-- Fase 4 — Cercanía
--
-- La columna `location` es geography(Point,4326) desde la Fase 2 y tiene su
-- índice GiST desde entonces (ADR 0005). Esta migración es lo que hace que
-- todo aquello sirva para algo: la consulta que responde "qué hay cerca".
--
-- ST_DWithin sobre geography calcula distancias reales sobre el elipsoide, en
-- metros, y usa el índice. No hay aquí ninguna aproximación con cuadrados de
-- latitud y longitud, que era exactamente la implementación improvisada que se
-- quiso evitar desde el principio.
-- ===========================================================================

create or replace function public.businesses_near(
  p_lat double precision,
  p_lng double precision,
  p_radius_m integer default 3000,
  p_limit integer default 20
)
returns setof public.businesses
language sql
stable
set search_path = ''
as $$
  select b.*
  from public.businesses b,
       lateral (
         select extensions.ST_SetSRID(
                  extensions.ST_MakePoint(p_lng, p_lat), 4326
                )::extensions.geography as punto
       ) origen
  -- Coordenadas fuera de rango no son un error que haya que explicar: no hay
  -- nada cerca de un punto que no existe.
  where p_lat between -90 and 90
    and p_lng between -180 and 180
    and b.status = 'approved'
    and b.location is not null
    and extensions.ST_DWithin(
          b.location,
          origen.punto,
          least(greatest(coalesce(p_radius_m, 3000), 100), 50000)
        )
  order by extensions.ST_Distance(b.location, origen.punto) asc, b.name asc
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;

comment on function public.businesses_near(double precision, double precision, integer, integer) is
  'Negocios aprobados dentro de un radio en metros, del mas cercano al mas lejano. SECURITY INVOKER: RLS sigue aplicandose.';

revoke execute on function public.businesses_near(double precision, double precision, integer, integer) from public;
grant execute on function public.businesses_near(double precision, double precision, integer, integer) to anon, authenticated;
