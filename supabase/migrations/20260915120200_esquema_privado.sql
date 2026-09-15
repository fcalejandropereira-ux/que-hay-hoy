-- ===========================================================================
-- Fase 1 — Esquema `private` para funciones auxiliares de RLS
--
-- is_platform_admin vivía en `public`, que PostgREST expone como API. Eso la
-- convertía en un endpoint /rest/v1/rpc/is_platform_admin con el que cualquier
-- usuario autenticado podía comprobar si un id concreto es administrador.
--
-- Las funciones auxiliares que solo existen para ser usadas dentro de
-- políticas RLS van a partir de ahora en el esquema `private`, que no se
-- expone por la API. Las políticas pueden llamarlas igualmente porque se
-- evalúan dentro de la base de datos.
-- ===========================================================================

create schema if not exists private;

comment on schema private is
  'Funciones auxiliares de RLS. No expuesto por PostgREST: no crear aquí nada que el cliente deba llamar.';

grant usage on schema private to authenticated;

-- Se recrea en `private` y se elimina de `public`.
create or replace function private.is_platform_admin(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.platform_admins pa where pa.user_id = uid
  );
$$;

comment on function private.is_platform_admin is
  'Comprueba si un usuario es administrador de la plataforma. Para usar dentro de políticas RLS declaradas `to authenticated`.';

revoke execute on function private.is_platform_admin(uuid) from public, anon;
grant execute on function private.is_platform_admin(uuid) to authenticated;

drop function if exists public.is_platform_admin(uuid);
