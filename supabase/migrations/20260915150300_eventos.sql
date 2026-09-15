-- ===========================================================================
-- Fase 4 — Flujo central de eventos
--
-- Un solo flujo de eventos, no un contador por pantalla (ADR 0006). La
-- explotación es de la Fase 6, pero la tabla se crea ahora por una razón
-- concreta: los datos que no se capturan hoy no se pueden analizar mañana.
--
-- Privacidad, que es el requisito que manda aquí:
--
--   · La tabla NO tiene política de SELECT. Ninguna. Ni el público, ni un
--     negocio sobre sus propios eventos, ni un usuario sobre los suyos. Con
--     RLS activado y sin política de lectura, PostgreSQL no devuelve ni una
--     fila por la API.
--   · Un negocio verá audiencia agregada cuando la Fase 6 construya las
--     consultas que la agregan. Nunca la fila individual, nunca quién.
--   · `user_id` lo pone un trigger, no el cliente: es lo único que garantiza
--     que un evento no pueda atribuirse a otra persona.
--
-- El enum crece a medida que se instrumenten pantallas. Tiene solo los tres
-- eventos que esta fase registra de verdad: un tipo que existe pero que nadie
-- escribe se convierte en un cero engañoso en el panel de un negocio.
-- ===========================================================================

create type public.analytics_event_type as enum (
  'search',
  'business_view',
  'category_view'
);

create table public.analytics_events (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  type public.analytics_event_type not null,

  -- Null cuando el visitante no tiene sesión, que será lo habitual.
  user_id uuid references auth.users (id) on delete set null,

  business_id uuid references public.businesses (id) on delete cascade,
  category_id uuid references public.categories (id) on delete set null,

  -- Texto normalizado de la búsqueda. Solo puede explotarse agregado (qué se
  -- busca en la ciudad), nunca por persona.
  query text,

  constraint analytics_events_query_longitud
    check (query is null or char_length(query) <= 120),
  -- Solo un evento de busqueda lleva texto buscado.
  constraint analytics_events_query_coherente
    check (query is null or type = 'search')
);

comment on table public.analytics_events is
  'Flujo central de eventos. Sin politica de SELECT a proposito: la audiencia solo se expone agregada.';
comment on column public.analytics_events.user_id is
  'Lo escribe un trigger con auth.uid(). El cliente no puede fijarlo.';

-- La consulta de la Fase 6: la audiencia de un negocio en un periodo.
create index analytics_events_business_idx
  on public.analytics_events (business_id, occurred_at desc)
  where business_id is not null;

-- Para el recorte por antigüedad, que habrá que hacer en cuanto esto crezca.
create index analytics_events_occurred_at_idx
  on public.analytics_events (occurred_at desc);

create or replace function public.set_analytics_event_defaults()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Se impone, no se acepta: si el cliente enviara user_id, se descarta.
  new.user_id := (select auth.uid());
  return new;
end;
$$;

create trigger analytics_events_set_defaults
  before insert on public.analytics_events
  for each row execute function public.set_analytics_event_defaults();

revoke execute on function public.set_analytics_event_defaults() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Privilegios y políticas
--
-- Se retira todo y se concede únicamente el INSERT de las columnas que
-- describen el evento. `id` es de identidad y `occurred_at` tiene default:
-- dejarlas fuera del GRANT impide fechar un evento en el pasado.
--
-- Sin política de SELECT no hay lectura posible por la API. El REVOKE del
-- privilegio es redundante con eso, y está a propósito: son dos capas
-- distintas, y la segunda sigue en pie si alguien añade una política por error.
-- ---------------------------------------------------------------------------
alter table public.analytics_events enable row level security;

revoke select, insert, update, delete on public.analytics_events from anon, authenticated;
grant insert (type, business_id, category_id, query)
  on public.analytics_events to anon, authenticated;

-- El WITH CHECK no comprueba quién escribe — cualquier visitante genera
-- eventos — sino contra qué. La subconsulta pasa por las políticas de
-- businesses, así que no se pueden fabricar eventos contra un negocio que
-- quien los envía no puede ver, ni usar la clave ajena como oráculo para
-- averiguar qué negocios existen.
create policy "Cualquiera registra eventos"
  on public.analytics_events for insert
  to anon, authenticated
  with check (
    business_id is null
    or exists (select 1 from public.businesses b where b.id = business_id)
  );
