-- ===========================================================================
-- Fase 6 — Tipos de evento nuevos
--
-- Va en una migración propia por una razón de PostgreSQL, no de estilo: un
-- valor añadido a un enum con `alter type ... add value` NO puede usarse en la
-- misma transacción que lo añade. La migración siguiente los necesita para una
-- restricción CHECK, así que tienen que estar confirmados antes.
--
-- Se añaden solo los dos que esta fase registra de verdad. La regla sigue
-- siendo la de la Fase 4: un tipo que existe pero que nadie escribe se
-- convierte en un cero engañoso en el panel de un negocio.
-- ===========================================================================

-- Pulsar WhatsApp, llamar o "cómo llegar". Es la señal de mayor intención
-- comercial que puede dar esta plataforma: no mide curiosidad, mide que
-- alguien decidió ir.
alter type public.analytics_event_type add value 'contact_click';

-- Visita a la pantalla SOLO HOY. Se mide aparte del Home a propósito: son dos
-- intenciones distintas — descubrir y aprovechar — y mezclarlas daría un
-- número que no significa nada.
alter type public.analytics_event_type add value 'today_view';
