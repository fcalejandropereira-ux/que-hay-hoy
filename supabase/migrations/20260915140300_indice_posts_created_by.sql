-- ===========================================================================
-- Fase 3 — Índice para posts.created_by
--
-- La clave foránea es `on delete set null`: borrar una cuenta obliga a
-- PostgreSQL a buscar sus publicaciones. Sin índice, eso es un recorrido
-- completo de la tabla que más va a crecer.
--
-- `businesses.created_by` ya tenía su índice por el mismo motivo; esto
-- mantiene la coherencia.
-- ===========================================================================

create index posts_created_by_idx on public.posts (created_by);
