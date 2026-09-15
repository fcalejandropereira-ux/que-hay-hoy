-- ===========================================================================
-- Fase 6 — Identidad de sesión anónima y deduplicación
--
-- La Fase 4 dejó el flujo de eventos escrito pero sin nada que permitiera
-- distinguir a una persona de otra, y con una deuda anotada: **antes de
-- enseñarle un solo número a un negocio hay que deduplicar**. Sin eso, quien
-- recarga el perfil diez veces cuenta diez.
--
-- Se resuelve con tres piezas:
--
--   1. `session_id`: un uuid aleatorio que vive en una cookie propia. No
--      identifica a nadie — no hay correo, ni nombre, ni IP — solo permite
--      contar personas en vez de recargas.
--   2. `occurred_hour`: columna generada, la hora del evento en UTC.
--   3. Un índice único sobre (sesión, tipo, hora, sujeto). La misma persona
--      viendo el mismo negocio en la misma hora escribe UNA fila, no veinte.
--      La deduplicación la impone el esquema, no la aplicación.
--
-- Lo que esto NO resuelve, y queda anotado: quien llame a la API directamente
-- puede rotar el uuid e inflar los números. La defensa de verdad es limitar
-- la frecuencia en el borde, y eso es de la Fase 8 con el lanzamiento.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Método de contacto
-- ---------------------------------------------------------------------------
create type public.contact_method as enum (
  'whatsapp',
  'phone',
  'directions',
  'website',
  'instagram',
  'facebook'
);

alter table public.analytics_events
  add column session_id uuid not null,
  add column contact_method public.contact_method,
  add column occurred_hour timestamp
    generated always as (date_trunc('hour', occurred_at at time zone 'UTC')) stored;

comment on column public.analytics_events.session_id is
  'Identificador aleatorio de visitante, de una cookie propia. No identifica a ninguna persona: solo permite contar personas en vez de recargas.';
comment on column public.analytics_events.occurred_hour is
  'Hora del evento en UTC. Existe para el indice de deduplicacion, no para consultar.';

alter table public.analytics_events
  add constraint analytics_events_contacto_coherente
    check (contact_method is null or type = 'contact_click'),
  -- Un clic de contacto sin decir en qué se pulsó no mide nada.
  add constraint analytics_events_contacto_completo
    check (type <> 'contact_click' or contact_method is not null),
  add constraint analytics_events_negocio_en_contacto
    check (type <> 'contact_click' or business_id is not null);

-- ---------------------------------------------------------------------------
-- Deduplicación
--
-- `nulls not distinct` es lo que hace que esto funcione: sin ello, dos visitas
-- a SOLO HOY — donde `business_id` es null — nunca chocarían entre sí, porque
-- en un índice único dos nulos son distintos por defecto.
-- ---------------------------------------------------------------------------
create unique index analytics_events_dedup_idx
  on public.analytics_events (
    session_id, type, occurred_hour,
    business_id, category_id, contact_method, query
  )
  nulls not distinct;

-- El cliente escribe `session_id` porque nadie más puede: la cookie vive en el
-- navegador y Postgres no la ve. `contact_method` describe el evento, así que
-- también. `occurred_hour` es generada y `user_id` lo pone el trigger.
grant insert (type, business_id, category_id, query, session_id, contact_method)
  on public.analytics_events to anon, authenticated;
