-- ===========================================================================
-- Borrar los datos de prueba — EJECUTADO EL 2026-09-17, ANTES DE ABRIR
--
-- Se conserva como registro de qué se borró y por qué. Volver a ejecutarlo hoy
-- no hace nada: ya no queda ninguna cuenta `@quehayhoy.dev` ni ninguno de esos
-- negocios.
--
-- El motivo era concreto. `seed-dev.sql` creaba tres cuentas cuya contraseña
-- estaba escrita en un archivo del repositorio, y una de ellas era
-- administradora de la plataforma: podía publicar, suspender y retirar
-- contenido de cualquier negocio.
--
-- Esto NO es una migración. No va en `migrations/` a propósito: una migración
-- se ejecuta en todos los entornos, y borrar las cuentas de prueba en
-- desarrollo es justo lo que no queremos.
--
-- Antes de ejecutarlo hay que tener ya:
--   1. La cuenta de administración real, creada por el registro normal.
--   2. Su rol:  insert into public.platform_admins (user_id, note)
--               values ('<uuid>', 'Administración de la plataforma');
--   3. Comprobado que esa cuenta entra en /admin.
--
-- Si se ejecuta antes, la plataforma se queda sin ningún administrador y
-- recuperarla exige la clave de servicio. Por eso la comprobación va DENTRO
-- de la transacción, no en una consulta aparte que alguien pueda saltarse.
-- ===========================================================================

do $$
declare
  admins_reales int;
  n_negocios int;
  n_cuentas int;
  n_eventos int;
  n_moderaciones int;
begin
  select count(*) into admins_reales
  from public.platform_admins pa
  join auth.users u on u.id = pa.user_id
  where u.email not like '%@quehayhoy.dev';

  if admins_reales = 0 then
    raise exception 'PARA: no quedaría ningún administrador real. Nada se ha borrado.';
  end if;

  -- Los negocios, nombrados uno a uno. `businesses.created_by` es
  -- `on delete set null`, así que NO se van solos al borrar a su dueño: se
  -- quedarían sin dueño y sin nadie que pudiera tocarlos.
  --
  -- Los tres primeros venían de `seed-dev.sql`. El cuarto no: lo creó el
  -- administrador a mano probando el alta, y por eso el guion original no lo
  -- nombraba. **Al reutilizar esto, revisar siempre qué hay de verdad en
  -- `businesses` en lugar de fiarse de esta lista.**
  --
  -- Con el negocio caen en cascada sus publicaciones, productos, promociones,
  -- horarios, pertenencias, denuncias, moderación y analítica.
  delete from public.businesses
  where slug in (
    'cafe-el-volcan',
    'panaderia-dona-chepa',
    'ferreteria-la-union',
    'cafeteria-pereira'
  );
  get diagnostics n_negocios = row_count;

  -- Las cuentas. Arrastra perfiles, pertenencias y el rol de administración.
  delete from auth.users where email like '%@quehayhoy.dev';
  get diagnostics n_cuentas = row_count;

  -- Lo que no colgaba de ningún negocio: eventos de SOLO HOY y de búsqueda.
  delete from public.analytics_events where business_id is null;
  get diagnostics n_eventos = row_count;

  -- Moderación que se quedó sin actor al borrar la administradora de prueba
  -- (`moderation_actions.actor_id` es `on delete set null`).
  delete from public.moderation_actions where actor_id is null;
  get diagnostics n_moderaciones = row_count;

  raise notice 'negocios=% cuentas=% eventos=% moderaciones=%',
    n_negocios, n_cuentas, n_eventos, n_moderaciones;
end $$;

-- Comprobación. Todas deben ser 0 menos `categorias`, que son datos de
-- referencia y se quedan.
select
  (select count(*) from auth.users where email like '%@quehayhoy.dev') as cuentas_prueba,
  (select count(*) from public.businesses) as negocios,
  (select count(*) from public.posts) as publicaciones,
  (select count(*) from public.content_reports) as denuncias,
  (select count(*) from public.analytics_events) as eventos,
  (select count(*) from public.categories) as categorias;

-- ---------------------------------------------------------------------------
-- Lo que esto NO borra: los archivos subidos
--
-- `storage.objects` no tiene clave ajena contra `businesses` ni contra
-- `auth.users`, así que los logos y portadas de los negocios borrados
-- sobreviven como archivos huérfanos, todavía accesibles por su URL pública.
--
-- Hay que borrarlos aparte, desde **Storage** en el panel de Supabase o con la
-- clave de servicio. Borrar la fila de `storage.objects` con SQL no vale: deja
-- el archivo en el almacén y encima invisible en el panel.
--
-- En este borrado quedó uno: el logo de `cafeteria-pereira`, en el bucket
-- `business-logos`.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- `supabase/seed-dev.sql` se borró del repositorio en el mismo commit, o el
-- siguiente que lo ejecutara volvería a crear las cuentas.
-- ---------------------------------------------------------------------------
