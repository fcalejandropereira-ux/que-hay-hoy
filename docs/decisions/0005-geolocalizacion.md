# 0005 — Geolocalización con PostGIS desde el primer día

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 0

## Contexto

El producto vive de la proximidad: negocios cerca de mí, promociones cerca de
mí, distancia a un local, búsquedas por zona. Empezamos en San Miguel, pero el
objetivo es cubrir El Salvador.

## Decisión

Cuando se cree la tabla `businesses` (Fase 2), la ubicación será una columna
`geography(Point, 4326)` de PostGIS, con índice GiST. La extensión PostGIS
(disponible en el proyecto, versión 3.3.7) se habilitará en esa misma
migración.

La ciudad activa vive hoy en `src/config/site.ts`, aislada, para poder
convertirla en una tabla `cities` sin tocar la lógica de negocio.

## Alternativas consideradas

- **Dos columnas `lat` y `lng` con fórmula de Haversine en SQL**: funciona con
  pocos negocios, pero no se indexa bien y cada consulta de cercanía recorre la
  tabla entera. Migrar después implicaría reescribir consultas y reindexar.
- **`earthdistance` / `cube`**: más ligero que PostGIS, pero se queda corto en
  cuanto aparecen polígonos de zona o cálculos de área.
- **Calcular distancias en la aplicación**: obliga a traer todos los negocios
  al servidor para ordenarlos. No escala.

## Consecuencias

- Las consultas de cercanía son `ST_DWithin` y `ST_Distance` con índice: rápidas
  desde el principio.
- Ordenar por distancia y filtrar por radio no requiere trabajo extra en la
  aplicación.
- Coste: una extensión más en la base de datos y un tipo de columna que hay que
  saber consultar. Se documentará en la migración que lo introduzca.
