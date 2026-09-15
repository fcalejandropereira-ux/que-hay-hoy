-- ===========================================================================
-- Fase 2 — Latitud y longitud derivadas
--
-- PostgREST devuelve una columna geography como su representación binaria en
-- hexadecimal, que la aplicación tendría que interpretar. Con dos columnas
-- generadas, leer las coordenadas es leer dos números.
--
-- `location` sigue siendo la fuente de verdad y la que tiene el índice GiST:
-- estas columnas son solo de lectura y se recalculan solas.
-- ===========================================================================

alter table public.businesses
  add column latitude double precision
    generated always as (extensions.st_y(location::extensions.geometry)) stored,
  add column longitude double precision
    generated always as (extensions.st_x(location::extensions.geometry)) stored;

comment on column public.businesses.latitude is
  'Derivada de location. Solo lectura: para cambiarla hay que escribir location.';
comment on column public.businesses.longitude is
  'Derivada de location. Solo lectura: para cambiarla hay que escribir location.';
