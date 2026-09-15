-- ===========================================================================
-- Fase 2 — slug con valor por defecto
--
-- El slug lo genera el trigger businesses_set_defaults, pero la columna no
-- tenía DEFAULT, así que el generador de tipos de Supabase la marcaba como
-- obligatoria al insertar: TypeScript exigía enviar un slug que el cliente ni
-- puede escribir (no tiene privilegio sobre esa columna).
--
-- Con un DEFAULT vacío el tipo generado pasa a ser opcional y el flujo real no
-- cambia: el trigger sustituye la cadena vacía por el slug generado, y la
-- restricción businesses_slug_formato garantiza que nunca quede vacía.
-- ===========================================================================

alter table public.businesses alter column slug set default '';

comment on column public.businesses.slug is
  'Identificador para la URL publica. Lo genera el trigger a partir del nombre; el DEFAULT vacio solo existe para que el cliente no tenga que enviarlo.';
