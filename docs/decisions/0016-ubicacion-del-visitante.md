# 0016 — Cercanía sin mapa: geolocalización a petición

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 4

## Contexto

Para responder "qué hay cerca" hacen falta dos cosas: dónde está el negocio y
dónde está quien pregunta.

Lo primero estaba resuelto desde la Fase 2 en el esquema — `location` es
`geography(Point,4326)` con índice GiST (ADR 0005) — pero no en la práctica:
las coordenadas se escriben a mano en dos campos numéricos, y nadie va a
teclear su latitud correctamente (ADR 0013).

La Fase 4 tenía previsto resolverlo con un selector de ubicación en mapa. Un
mapa interactivo significa una librería de mapas nueva.

## Decisión

**No se añade librería de mapas en esta fase.** La cercanía se resuelve con la
geolocalización del navegador, que no es una dependencia:

- En el lado de quien busca, un botón pide la ubicación y lleva al directorio
  ordenado por distancia.
- En el lado del negocio, las coordenadas se siguen escribiendo a mano.

El permiso **se pide al pulsar, nunca al cargar la página**: un permiso que
salta solo se deniega, y una denegación en Chrome es difícil de revertir para
quien no sabe dónde mirar.

Las coordenadas se **redondean a tres decimales** (unos 110 metros) antes de
ponerlas en la URL. Basta de sobra para ordenar por cercanía dentro de una
ciudad y no señala el portal de nadie, que es donde acabaría el dato: en el
historial del navegador y en los registros del servidor.

## Alternativas consideradas

- **Leaflet con teselas de OpenStreetMap.** Sin clave de API y sin factura, que
  es su mejor argumento. Se descarta _en esta fase_: es la única pieza de todo
  el descubrimiento que exige tecnología nueva, y ninguna de las pantallas que
  construye la Fase 4 la necesita para funcionar. Quien busca ordena por
  distancia sin ver un mapa, y "cómo llegar" ya abre la aplicación de mapas del
  teléfono, que es donde la gente quiere acabar de todos modos.
- **Un selector de zona a mano** ("Centro", "La Merced"...) como alternativa a
  la geolocalización. Se descarta porque no existen zonas definidas de San
  Miguel: habría que inventarlas, y una lista inventada envejece mal y engaña.
- **Preguntar la ubicación al cargar el Home.** Descartada arriba.

## Consecuencias

- Si alguien deniega el permiso, no hay plan B: ve el directorio completo, sin
  ordenar por cercanía. Es una degradación honesta.
- La geolocalización exige HTTPS. Funciona en `localhost` y en Vercel; no
  funcionaría en una IP de red local, que es la única forma de probarlo desde
  el móvil en desarrollo.
- **El mapa sigue haciendo falta**, y esta decisión no lo niega: mientras las
  coordenadas se escriban a mano, casi ningún negocio las tendrá, y el
  directorio por cercanía enseñará muy poco. Es la primera candidata para la
  fase siguiente, con su ADR propio cuando se decida la librería.
- El orden lo calcula PostGIS sobre el elipsoide, con el índice. La distancia
  que se muestra la recalcula la aplicación con el haversine sobre una esfera,
  porque una función que devuelve `setof businesses` no puede añadir una
  columna sin enumerar a mano todas las demás y quedarse desfasada al primer
  campo nuevo. Los dos números difieren menos del 0,5 % a escala de ciudad:
  irrelevante para una etiqueta que dice "a 450 m".
