# 0004 — Una tabla central de publicaciones, no una por tipo

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 0

## Contexto

Los negocios publicarán promociones, novedades, eventos y destacados de
producto. Todos esos contenidos aparecen en el mismo feed, se guardan igual, se
comparten igual, se reportan igual y se miden igual.

## Decisión

Una tabla central `posts` con un campo `type`
(`promotion`, `product`, `announcement`, `event`) y campos comunes: título,
descripción, imagen, negocio, producto relacionado, `starts_at`, `ends_at` y
estado.

Los datos específicos de un tipo viven en tablas satélite cuando lo justifican:
`promotions` guardará descuento, condiciones y cupo.

Los **productos siguen siendo entidades separadas**: un producto es catálogo
permanente, una publicación es contenido temporal.

## Alternativas consideradas

- **Una tabla por tipo** (`promotions`, `announcements`, `events`): cada
  consulta del feed sería una unión de tres o cuatro tablas, y añadir un tipo
  nuevo obligaría a tocar el feed, los guardados, los reportes y la analítica.
- **Todo en una tabla, incluidos los productos**: mezclaría catálogo con
  contenido temporal y haría imposible responder de forma limpia a
  _qué vende este negocio_.

## Consecuencias

- El feed, los guardados y la analítica apuntan a una sola entidad.
- La temporalidad (`starts_at`, `ends_at`) está en el diseño desde el
  principio: el concepto SOLO HOY de la Fase 5 es una consulta sobre esos
  campos, no una tabla nueva ni una migración.
- Habrá columnas que no apliquen a todos los tipos. Se aceptan restricciones
  `CHECK` por tipo para mantener la integridad.
