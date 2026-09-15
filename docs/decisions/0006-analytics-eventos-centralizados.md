# 0006 — Analytics como un flujo central de eventos

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 0

## Contexto

Los negocios pagarán, eventualmente, por entender su alcance: qué productos
generan interés, qué promociones funcionan, cuánta gente pulsa WhatsApp. Al
mismo tiempo, el sistema de recomendaciones necesita saber qué ha visto y
guardado cada usuario. Son dos productos distintos alimentados por los mismos
hechos.

## Decisión

Un único flujo de eventos en la tabla `analytics_events`, con una forma común:
tipo de evento, usuario, entidad de destino, negocio, momento y metadatos.

Prohibido crear contadores o tablas de métricas aisladas dentro de cada
pantalla. Toda métrica se deriva del flujo de eventos.

## Alternativas consideradas

- **Contadores por entidad** (`products.view_count`): baratos de leer, pero
  pierden el detalle. En cuanto alguien pregunta cuándo o quién, hay que
  rehacerlo todo, y no sirven para recomendar.
- **Herramienta externa de analítica de producto**: buena para entender el uso
  de la app, pero los datos se quedan fuera de la base de datos y no pueden
  alimentar consultas de recomendación ni el dashboard del negocio.

## Consecuencias

- El dashboard del negocio (Fase 6), la métrica de intención comercial y las
  recomendaciones (Fase 10) se construyen sobre la misma tabla.
- La tabla crecerá rápido: habrá que particionar por fecha y precalcular
  agregados con vistas materializadas. Se asume y se planifica.
- Los eventos guardan usuario, así que la tabla contiene datos personales:
  RLS restringe el acceso, y a los negocios solo se les exponen agregados.
  Ver [`../SECURITY.md`](../SECURITY.md).
- La instrumentación debe ser una utilidad compartida, no llamadas sueltas
  repartidas por los componentes.
