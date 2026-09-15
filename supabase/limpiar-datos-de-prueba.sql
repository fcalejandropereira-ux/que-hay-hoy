-- ===========================================================================
-- Borrar los datos de prueba — SE EJECUTA UNA VEZ, ANTES DE ABRIR AL PÚBLICO
--
-- `seed-dev.sql` crea tres cuentas para poder probar sin depender del correo.
-- Una de ellas es administradora de la plataforma: tiene permiso para
-- publicar, suspender y retirar contenido de cualquier negocio, y su
-- contraseña está escrita en un archivo del repositorio.
--
-- Esto NO es una migración. No va en `migrations/` a propósito: una migración
-- se ejecuta en todos los entornos, y borrar las cuentas de prueba en
-- desarrollo es justo lo que no queremos.
--
-- Antes de ejecutarlo:
--   1. Crear la cuenta de administración real por el registro normal.
--   2. Darle el rol:  insert into public.platform_admins (user_id, note)
--                     values ('<uuid>', 'Administración de la plataforma');
--   3. Comprobar que puede entrar en /admin.
--
-- Ejecutar solo después de eso. Si se ejecuta antes, la plataforma se queda
-- sin ningún administrador y recuperarla exige la clave de servicio.
-- ===========================================================================

-- Cuántos administradores reales quedarán. Si esto devuelve 0, PARA.
select count(*) as administradores_reales
from public.platform_admins pa
join auth.users u on u.id = pa.user_id
where u.email not like '%@quehayhoy.dev';

-- ---------------------------------------------------------------------------
-- El borrado
--
-- Basta con las cuentas: todo lo demás cuelga de ellas o de sus negocios.
-- `businesses.created_by` es `on delete set null`, así que los negocios de
-- prueba NO se van solos y hay que nombrarlos.
-- ---------------------------------------------------------------------------
begin;

-- Los negocios de prueba, con su contenido, sus horarios, sus denuncias y su
-- analítica: todo cuelga de `businesses` con `on delete cascade`.
delete from public.businesses
where slug in (
  'cafe-el-volcan',
  'panaderia-dona-chepa',
  'ferreteria-la-union'
);

-- Las cuentas. Arrastra perfiles, pertenencias y el rol de administración.
delete from auth.users where email like '%@quehayhoy.dev';

-- Lo que pudiera quedar suelto: eventos sin negocio (SOLO HOY, búsquedas) y
-- actuaciones de moderación de las pruebas.
delete from public.analytics_events where business_id is null;
delete from public.moderation_actions where actor_id is null;

-- Comprobación antes de confirmar. Las cuatro deben ser 0.
select
  (select count(*) from auth.users where email like '%@quehayhoy.dev') as cuentas,
  (select count(*) from public.businesses) as negocios,
  (select count(*) from public.content_reports) as denuncias,
  (select count(*) from public.analytics_events) as eventos;

commit;

-- ---------------------------------------------------------------------------
-- Después de esto, borrar también `supabase/seed-dev.sql` del repositorio, o
-- el siguiente que lo ejecute volverá a crear las cuentas.
-- ---------------------------------------------------------------------------
