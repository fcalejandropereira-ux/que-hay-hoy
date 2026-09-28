# 0018 — SOLO HOY es lo que se acaba, no lo que hay

**Fecha:** 2026-09-15 · **Estado:** sustituida por [0030](0030-solo-hoy-es-lo-que-ocurre-hoy.md) el 2026-09-28 · **Fase:** 5

> Lo que se acaba hoy dejó de ser SOLO HOY: una promoción de un mes no es de
> hoy aunque sea su último día. Ahora es lo que **ocurre** hoy, con su hora.
> Se conserva lo que sigue valiendo de aquí: el día es el de la ciudad, no el
> del servidor.

## Contexto

El producto se llama «¿Qué hay hoy?» y SOLO HOY es su concepto central. Al
construirlo había que decidir qué significa exactamente, y hay dos lecturas
razonables:

- **Lo que está publicado hoy.** Todo lo vigente en este momento.
- **Lo que se acaba hoy.** Solo lo que tiene fecha de fin dentro del día.

La primera es la lectura literal. La segunda es la que hace salir de casa.

## Decisión

`/hoy` muestra **lo que termina hoy**, ordenado de lo que menos queda a lo que
más. Lo vigente sin caducidad ya lo enseña el Home.

Una promoción sin fecha de fin puede ser excelente, pero no crea ninguna razón
para ir hoy en vez de mañana. La urgencia está en `ends_at`, no en `starts_at`.

La pantalla tiene una segunda sección, «Promociones activas», con las que
siguen en pie más allá de hoy. Va debajo y con menos peso: es contexto, no
titular.

El aviso del Home solo aparece **cuando de verdad hay algo que termina hoy**.
Un enlace permanente a una pantalla que a veces está vacía enseña a ignorarlo.

## Tal como se anticipó, no hizo falta ninguna tabla

El [ADR 0004](0004-publicaciones-unificadas.md) escribió en la Fase 0 que «el
concepto SOLO HOY de la Fase 5 es una consulta sobre esos campos, no una tabla
nueva ni una migración». Se cumplió: `/hoy` es un filtro sobre `starts_at` y
`ends_at`, que existen en `posts` desde la Fase 3.

## El día es el de la ciudad, no el del servidor

«Hoy» no es un rango de UTC. A las 23:30 en San Miguel ya es el día siguiente
en UTC, y en producción el servidor está en UTC: calcular el día con
`new Date()` a secas habría vaciado la pantalla seis horas antes de tiempo,
todas las noches, y nunca en desarrollo.

`cityDayRange()` calcula el rango en hora de la ciudad, con el mismo desfase
fijo que el [ADR 0014](0014-zona-horaria.md). Es el mismo error de zona
horaria de la Fase 3, esta vez aplicado a un día entero en lugar de a una hora
suelta.

## Consecuencias

- Una publicación sin `ends_at` **nunca** sale en SOLO HOY, por vigente que
  esté. Es deliberado, y conviene decírselo al negocio cuando la pantalla de
  publicar explique para qué sirve poner una fecha de fin.
- El orden por `ends_at` ascendente hace que lo que está a punto de expirar
  encabece la lista. Es el único sitio del producto donde el orden no es por
  novedad.
- Se mantiene el tope por negocio del Home: sin él, una cadena con diez locales
  se queda la pantalla de la urgencia entera.
- La Fase 6 tendrá que medir esta pantalla aparte del Home. Son dos intenciones
  distintas — descubrir y aprovechar — y mezclarlas daría un número que no
  significa nada.
