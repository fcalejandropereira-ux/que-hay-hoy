-- ===========================================================================
-- Fase 4 — Búsqueda
--
-- Se usa la búsqueda de texto completo que trae PostgreSQL, con el diccionario
-- `spanish` y `unaccent`. No se instala pg_trgm ni PGroonga: ambos estaban
-- disponibles, pero el problema presente — encontrar un negocio o un producto
-- por su nombre, escrito con o sin tildes, en singular o en plural, mientras
-- se teclea — lo resuelve lo que ya está instalado. Ver ADR 0015.
--
-- Tres piezas:
--   1. private.immutable_unaccent(), porque una columna generada exige una
--      función inmutable y unaccent() no lo es.
--   2. search_vector: columna generada y almacenada, con pesos por campo.
--   3. search_businesses() / search_products(): funciones SECURITY INVOKER,
--      así que las políticas RLS de las tablas que leen siguen aplicándose.
--      Una función de búsqueda SECURITY DEFINER habría convertido el buscador
--      en una vía para leer lo que RLS oculta.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- 0. `private` deja de ser solo "ayudantes de RLS"
--
-- Pasa a ser el sitio de todo lo que debe ejecutarse dentro de la base de
-- datos sin aparecer en la API. PostgREST no expone este esquema, así que dar
-- USAGE a anon no lo hace alcanzable desde fuera: solo permite que las
-- funciones de búsqueda, que sí son públicas, llamen a sus ayudantes.
-- ---------------------------------------------------------------------------
grant usage on schema private to anon;

comment on schema private is
  'Ayudantes que se ejecutan dentro de la base de datos: politicas RLS y funciones de apoyo. PostgREST no expone este esquema.';

-- ---------------------------------------------------------------------------
-- 1. unaccent inmutable
--
-- extensions.unaccent() está declarada STABLE porque depende del diccionario
-- que tenga cargado el servidor. Una columna generada solo admite funciones
-- IMMUTABLE, así que se envuelve declarando la inmutabilidad. Es el modismo
-- documentado de PostgreSQL, y es cierto mientras nadie modifique el
-- diccionario `unaccent`, cosa que este proyecto no hace.
--
-- Si algún día se cambiara el diccionario habría que reconstruir las columnas
-- generadas. Queda anotado aquí porque es la única trampa de este enfoque.
--
-- Hace falta conceder EXECUTE a quien inserta: la expresión de una columna
-- generada se evalúa con los privilegios de quien escribe la fila, no con los
-- del dueño de la tabla. Comprobado: sin el GRANT, el INSERT falla con 42501.
-- ---------------------------------------------------------------------------
create or replace function private.immutable_unaccent(p_text text)
returns text
language sql
immutable
strict
parallel safe
set search_path = ''
as $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, p_text);
$$;

comment on function private.immutable_unaccent(text) is
  'unaccent envuelto como IMMUTABLE para poder usarlo en columnas generadas. No modificar el diccionario unaccent sin reconstruir search_vector.';

revoke execute on function private.immutable_unaccent(text) from public;
grant execute on function private.immutable_unaccent(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. De lo que teclea una persona a una tsquery
--
-- La conversión se hace en la base de datos, no en la aplicación, para que sea
-- imposible saltársela llamando a la API directamente: to_tsquery() sobre
-- texto sin limpiar revienta con un error de sintaxis en cuanto alguien
-- escribe "&" o un paréntesis.
--
-- Cada palabra se convierte en un prefijo (`cafe:*`) para que el buscador
-- responda mientras se escribe, y se unen con AND: cuantas más palabras, menos
-- resultados, que es lo que una persona espera.
--
-- Se limita a 8 palabras de 40 caracteres. Sin ese tope, un texto largo
-- produce una tsquery enorme y cara de evaluar; es entrada pública.
-- ---------------------------------------------------------------------------
create or replace function private.to_search_query(p_text text)
returns tsquery
language sql
stable
parallel safe
set search_path = ''
as $$
  select to_tsquery('spanish', string_agg(palabra || ':*', ' & '))
  from (
    select left(palabra, 40) as palabra
    from unnest(
      string_to_array(
        trim(regexp_replace(
          lower(private.immutable_unaccent(coalesce(p_text, ''))),
          '[^a-z0-9]+', ' ', 'g'
        )),
        ' '
      )
    ) as palabra
    where palabra <> ''
    limit 8
  ) palabras;
$$;

comment on function private.to_search_query(text) is
  'Convierte texto libre en una tsquery de prefijos. Devuelve null si no queda ninguna palabra, y una tsquery vacia si todas son palabras vacias: en ambos casos no encuentra nada.';

revoke execute on function private.to_search_query(text) from public;
grant execute on function private.to_search_query(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Vectores de búsqueda
--
-- Los pesos ordenan el resultado sin necesidad de reglas en la aplicación:
-- quien busca "café" espera antes el negocio que se llama así que aquel cuya
-- descripción lo menciona de pasada.
--
--   A  nombre        lo que la gente teclea
--   B  descripción   contexto
--   C  dirección     solo en negocios, para buscar por colonia o calle
-- ---------------------------------------------------------------------------
alter table public.businesses
  add column search_vector tsvector
  generated always as (
    setweight(to_tsvector('spanish', private.immutable_unaccent(coalesce(name, ''))), 'A')
    || setweight(to_tsvector('spanish', private.immutable_unaccent(coalesce(description, ''))), 'B')
    || setweight(to_tsvector('spanish', private.immutable_unaccent(coalesce(address, ''))), 'C')
  ) stored;

comment on column public.businesses.search_vector is
  'Columna generada para la busqueda de texto completo. No se escribe: se recalcula sola al cambiar nombre, descripcion o direccion.';

alter table public.products
  add column search_vector tsvector
  generated always as (
    setweight(to_tsvector('spanish', private.immutable_unaccent(coalesce(name, ''))), 'A')
    || setweight(to_tsvector('spanish', private.immutable_unaccent(coalesce(description, ''))), 'B')
  ) stored;

comment on column public.products.search_vector is
  'Columna generada para la busqueda de texto completo.';

create index businesses_search_idx on public.businesses using gin (search_vector);
create index products_search_idx on public.products using gin (search_vector);

-- ---------------------------------------------------------------------------
-- 4. Las funciones que expone la API
--
-- SECURITY INVOKER (el valor por defecto): se ejecutan con los permisos de
-- quien llama, así que las políticas RLS de businesses y products se aplican
-- igual que en cualquier otra consulta. Es la razón de que no haya que repetir
-- aquí ninguna regla de visibilidad.
--
-- El filtro por `approved` no es seguridad, es criterio: RLS ya oculta lo que
-- no es público, pero un miembro tiene visibilidad sobre su propio negocio
-- pendiente y no debe encontrárselo mezclado en un buscador público.
--
-- El límite se acota en la propia función: p_limit llega de la API y sin tope
-- sería una forma barata de pedir la tabla entera.
-- ---------------------------------------------------------------------------
create or replace function public.search_businesses(
  p_query text,
  p_limit integer default 20
)
returns setof public.businesses
language sql
stable
set search_path = ''
as $$
  select b.*
  from public.businesses b,
       lateral (select private.to_search_query(p_query) as q) consulta
  where consulta.q is not null
    and b.status = 'approved'
    and b.search_vector @@ consulta.q
  order by
    ts_rank(b.search_vector, consulta.q) desc,
    b.is_verified desc,
    b.name asc
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;

comment on function public.search_businesses(text, integer) is
  'Busca negocios aprobados por nombre, descripcion y direccion. SECURITY INVOKER: RLS sigue aplicandose.';

revoke execute on function public.search_businesses(text, integer) from public;
grant execute on function public.search_businesses(text, integer) to anon, authenticated;

create or replace function public.search_products(
  p_query text,
  p_limit integer default 20
)
returns setof public.products
language sql
stable
set search_path = ''
as $$
  select p.*
  from public.products p,
       lateral (select private.to_search_query(p_query) as q) consulta
  where consulta.q is not null
    and p.search_vector @@ consulta.q
    -- Un producto se busca solo si su negocio es público. La condición se
    -- delega en businesses en vez de repetir aquí qué estado es visible.
    and exists (
      select 1 from public.businesses b
      where b.id = p.business_id and b.status = 'approved'
    )
  order by
    ts_rank(p.search_vector, consulta.q) desc,
    p.is_available desc,
    p.is_featured desc,
    p.name asc
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;

comment on function public.search_products(text, integer) is
  'Busca productos de negocios aprobados por nombre y descripcion. SECURITY INVOKER: RLS sigue aplicandose.';

revoke execute on function public.search_products(text, integer) from public;
grant execute on function public.search_products(text, integer) to anon, authenticated;
