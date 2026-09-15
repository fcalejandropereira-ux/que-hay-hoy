# 0013 — Coordenadas: PostGIS con columnas derivadas y captura manual

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 2

## Contexto

El [ADR 0005](0005-geolocalizacion.md) fijó que la ubicación sería
`geography(Point, 4326)` de PostGIS. Al implementarlo aparecieron dos asuntos
prácticos.

**Leer.** PostgREST devuelve una columna `geography` como su representación
binaria en hexadecimal (`0101000020E6100000...`). La aplicación tendría que
interpretarla para algo tan simple como pintar un enlace a Google Maps.

**Escribir.** Capturar coordenadas cómodamente pide un mapa interactivo, y eso
significa una librería de mapas más una clave de API: dependencias que hoy no
tenemos ningún otro motivo para añadir.

## Decisión

**Para leer**, dos columnas generadas:

```sql
alter table public.businesses
  add column latitude double precision
    generated always as (extensions.st_y(location::extensions.geometry)) stored,
  add column longitude double precision
    generated always as (extensions.st_x(location::extensions.geometry)) stored;
```

`location` sigue siendo la fuente de verdad y la que tiene el índice GiST;
estas dos son de solo lectura y se recalculan solas.

**Para escribir**, dos campos numéricos en el formulario de edición, con la
instrucción de copiarlos desde Google Maps (clic derecho sobre el local). La
acción compone el punto:

```ts
`SRID=4326;POINT(${longitude} ${latitude})`;
```

Las coordenadas solo se guardan si están las dos: media coordenada no ubica
nada.

## Alternativas consideradas

- **Una vista o un RPC que devuelva lat/lng**: más piezas que mantener para el
  mismo resultado que dos columnas generadas.
- **Guardar lat/lng como columnas normales y prescindir de PostGIS**: es
  justamente lo que el ADR 0005 descartó; las consultas de cercanía de la
  Fase 4 dejarían de poder indexarse.
- **Añadir ya un mapa interactivo**: mejor experiencia, pero introduce una
  dependencia y una clave de API antes de que exista la pantalla que las
  justifica (la búsqueda por cercanía, Fase 4).

## Consecuencias

- Leer coordenadas es leer dos números; ningún código de la aplicación conoce
  el formato de PostGIS.
- Rellenar las coordenadas a mano es incómodo, y muchos negocios las dejarán
  vacías al principio. Se asume: el enlace de "Cómo llegar" cae en la
  dirección escrita cuando no hay punto.
- Cuando la Fase 4 traiga el mapa, sustituir los dos campos por un selector no
  cambia nada del modelo de datos: la acción seguirá escribiendo `location`.
- El tipo generado de `location` es `unknown`, lo que es correcto: la
  aplicación nunca debe leerlo directamente.
