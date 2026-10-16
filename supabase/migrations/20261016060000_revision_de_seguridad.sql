-- Revisión de seguridad del 2026-10-15 (docs/SECURITY.md, sección 17).
--
-- Nada de esto cambia lo que la aplicación hace hoy: RLS ya cerraba cada
-- caso. Son segundas cerraduras, por si un día una política se escribe mal.

-- 1. Privilegios que la API no usa ---------------------------------------
--
-- Supabase da por defecto TRUNCATE, TRIGGER y REFERENCES a `anon` y a
-- `authenticated` en cada tabla nueva. PostgREST no los expone, pero TRUNCATE
-- no pasa por RLS: si algún día una función los alcanzara, vaciaría la tabla
-- entera. Nadie los necesita.
revoke truncate, trigger, references
  on all tables in schema public
  from anon, authenticated;

alter default privileges for role postgres in schema public
  revoke truncate, trigger, references on tables from anon, authenticated;

-- `anon` tenía INSERT, UPDATE y DELETE en tablas donde ninguna política se lo
-- deja usar. Sin el privilegio, el día que se escriba una política con el rol
-- equivocado sigue sin poder. `analytics_events` se queda: el servidor escribe
-- como `anon` con el secreto de escritura (ADR 0021).
revoke insert, update, delete
  on public.business_hours,
     public.business_members,
     public.categories,
     public.product_categories,
     public.products,
     public.profiles
  from anon;

revoke delete on public.promotions from anon;

-- 2. Lo que se pinta como enlace o como imagen ------------------------------
--
-- Los formularios validan estas columnas, pero un negocio también puede
-- escribirlas directamente contra la API con su sesión. La base de datos es
-- la última palabra: una web es una web, y una imagen viene de nuestro
-- Storage.

alter table public.businesses
  add constraint businesses_website_es_web check (
    website is null or (website ~* '^https?://[^/\s]+' and char_length(website) <= 300)
  ),
  add constraint businesses_logo_de_storage check (
    logo_url is null
    or logo_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/'
  ),
  add constraint businesses_portada_de_storage check (
    cover_url is null
    or cover_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/'
  );

alter table public.posts
  add constraint posts_imagen_de_storage check (
    image_url is null
    or image_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/'
  );

alter table public.products
  add constraint products_imagen_de_storage check (
    image_url is null
    or image_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/'
  );

alter table public.profiles
  add constraint profiles_avatar_de_storage check (
    avatar_url is null
    or avatar_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/'
  );
