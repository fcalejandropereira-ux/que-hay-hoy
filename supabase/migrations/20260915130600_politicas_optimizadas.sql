-- ===========================================================================
-- Fase 2 — Consolidación de políticas RLS
--
-- Los advisors de rendimiento detectaron varias políticas permisivas para el
-- mismo rol y la misma acción. PostgreSQL las combina con OR, pero evalúa
-- todas las expresiones en cada consulta, y la del directorio de negocios es
-- la más frecuente de la aplicación.
--
-- Dos cambios:
--
--   1. Una sola política de SELECT por rol y tabla, con las condiciones
--      ordenadas de más barata a más cara. La comparación de status corta el
--      OR antes de llamar a ninguna función en el caso habitual.
--
--   2. Las políticas FOR ALL se dividen en INSERT, UPDATE y DELETE. Su parte
--      de SELECT era la que se solapaba con la política de lectura.
--
-- Además, is_platform_admin() se envuelve en un subselect: al no depender de
-- la fila, PostgreSQL lo evalúa una vez por consulta en lugar de una vez por
-- fila.
-- ===========================================================================

-- businesses ---------------------------------------------------------------
drop policy "Los negocios aprobados son públicos" on public.businesses;
drop policy "El equipo ve su negocio en cualquier estado" on public.businesses;
drop policy "Los administradores ven todos los negocios" on public.businesses;

create policy "Los negocios aprobados son públicos"
  on public.businesses for select
  to anon
  using (status = 'approved');

create policy "Visibilidad de negocios para usuarios con sesión"
  on public.businesses for select
  to authenticated
  using (
    status = 'approved'
    or (select private.is_platform_admin())
    or private.is_business_member(id)
  );

-- categories ---------------------------------------------------------------
drop policy "Las categorías activas son públicas" on public.categories;
drop policy "Los administradores leen todas las categorías" on public.categories;
drop policy "Los administradores gestionan las categorías" on public.categories;

create policy "Las categorías activas son públicas"
  on public.categories for select
  to anon
  using (is_active);

create policy "Visibilidad de categorías para usuarios con sesión"
  on public.categories for select
  to authenticated
  using (is_active or (select private.is_platform_admin()));

create policy "Los administradores crean categorías"
  on public.categories for insert
  to authenticated
  with check ((select private.is_platform_admin()));

create policy "Los administradores editan categorías"
  on public.categories for update
  to authenticated
  using ((select private.is_platform_admin()))
  with check ((select private.is_platform_admin()));

create policy "Los administradores borran categorías"
  on public.categories for delete
  to authenticated
  using ((select private.is_platform_admin()));

-- business_members ---------------------------------------------------------
drop policy "Los propietarios gestionan el equipo" on public.business_members;

create policy "Los propietarios añaden miembros"
  on public.business_members for insert
  to authenticated
  with check (private.has_business_role(business_id, array['owner']::public.business_role[]));

create policy "Los propietarios cambian el rol de un miembro"
  on public.business_members for update
  to authenticated
  using (private.has_business_role(business_id, array['owner']::public.business_role[]))
  with check (private.has_business_role(business_id, array['owner']::public.business_role[]));

create policy "Los propietarios quitan miembros"
  on public.business_members for delete
  to authenticated
  using (private.has_business_role(business_id, array['owner']::public.business_role[]));

-- business_hours -----------------------------------------------------------
drop policy "El equipo gestiona los horarios" on public.business_hours;

create policy "El equipo añade tramos horarios"
  on public.business_hours for insert
  to authenticated
  with check (private.is_business_member(business_id));

create policy "El equipo edita tramos horarios"
  on public.business_hours for update
  to authenticated
  using (private.is_business_member(business_id))
  with check (private.is_business_member(business_id));

create policy "El equipo borra tramos horarios"
  on public.business_hours for delete
  to authenticated
  using (private.is_business_member(business_id));
