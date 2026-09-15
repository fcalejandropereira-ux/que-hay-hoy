-- ===========================================================================
-- Fase 1 — Endurecimiento de las funciones creadas en la migración anterior
--
-- Corrige tres avisos de los advisors de seguridad de Supabase:
--
--   1. set_updated_at tenía search_path mutable.
--   2. handle_new_user quedaba expuesta como RPC en /rest/v1/rpc/.
--      Es una función de trigger: nadie debe poder invocarla directamente.
--   3. is_platform_admin quedaba expuesta a usuarios anónimos, que podrían
--      comprobar si un id concreto es administrador.
--
-- Nota sobre platform_admins: los advisors avisan de que tiene RLS activado
-- sin políticas. Es deliberado: significa "nadie accede con la clave
-- publicable". Ver docs/decisions/0011-rol-de-administrador.md
-- ===========================================================================

-- 1. search_path fijo. La función solo usa now(), de pg_catalog.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- 2. La función de trigger no se expone como RPC.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- 3. Solo los usuarios autenticados pueden evaluar is_platform_admin.
--    Consecuencia de diseño: las políticas que comprueben "es admin" deben
--    declararse `to authenticated`, nunca en políticas para anon.
revoke execute on function public.is_platform_admin(uuid) from public, anon;
grant execute on function public.is_platform_admin(uuid) to authenticated;
