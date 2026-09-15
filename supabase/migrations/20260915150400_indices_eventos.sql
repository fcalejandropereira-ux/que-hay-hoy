-- ===========================================================================
-- Fase 4 — Índices de claves ajenas en analytics_events
--
-- Los dos `on delete set null` de esta tabla no tenían índice. Es el mismo
-- problema que se corrigió en posts.created_by en la Fase 3, pero aquí importa
-- más: analytics_events va a ser, con diferencia, la tabla más grande del
-- sistema, y borrar un usuario la recorrería entera para poner su user_id a
-- null. Borrar una cuenta es una operación normal, no un caso raro.
--
-- Ambos índices son parciales. La mayoría de los eventos serán anónimos y casi
-- ninguno llevará categoría, así que indexar solo las filas que tienen valor
-- deja un índice mucho más pequeño y abarata la escritura, que es lo que esta
-- tabla hace todo el rato.
-- ===========================================================================

create index analytics_events_user_id_idx
  on public.analytics_events (user_id)
  where user_id is not null;

create index analytics_events_category_id_idx
  on public.analytics_events (category_id, occurred_at desc)
  where category_id is not null;
