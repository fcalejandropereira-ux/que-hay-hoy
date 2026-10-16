# 0030 — SOLO HOY es lo que ocurre hoy, con su hora

**Fecha:** 2026-09-28 · **Estado:** aceptada, modificada por [0038](0038-sin-entrar-ni-promociones.md) (ya no hay página `/promociones`) · **Fase:** transversal · **Sustituye a:** [0018](0018-solo-hoy.md)

## Contexto

El dueño lo dijo así: «Solo hoy es el alma del proyecto». Y señaló tres
cosas que no funcionaban:

- **Un evento no podía decir a qué hora era ni cuánto duraba.** Solo tenía
  «se publica» y «deja de mostrarse», que son cuándo se _ve_, no cuándo
  _pasa_. Su «Evento de prueba de café» se veía dos días enteros sin hora.
- **«Solo hoy» enseñaba lo que no es de hoy.** El ADR 0018 lo definió como
  lo que _termina_ hoy, así que una promoción de un mes salía el día que
  caducaba, y debajo había una sección con todas las promociones vigentes.
  Una promoción de un mes no es de hoy.
- **Una promoción de todos los martes había que publicarla cada martes.**

Y pidió un aviso: si el evento es a las seis y alguien lo mira a las cinco,
que le diga «es en una hora», y que se note.

## Decisión

### 1. Lo que se ve y lo que pasa son dos cosas

`starts_at` y `ends_at` siguen diciendo cuándo se **ve** una publicación, y
de ellos siguen dependiendo RLS, los límites del plan, el feed y la
moderación: ninguno cambia. Lo nuevo dice cuándo **pasa**, en `posts`:

| Columna            | Qué es                                                   |
| ------------------ | -------------------------------------------------------- |
| `schedule`         | `range` (varios días), `day` (un día), `weekly` (semana) |
| `occurs_on`        | Para `day`: el día del calendario de la ciudad           |
| `weekdays`         | Para `weekly`: los días, 0 = domingo (como los horarios) |
| `time_start`       | Hora de pared de la ciudad. Null = todo el día           |
| `duration_minutes` | Cuánto dura. Va siempre con la hora                      |

Un CHECK exige a cada forma sus datos y le prohíbe los de las otras, con los
`is not null` explícitos de siempre.

**Todo lo publicado antes queda como `range`**: se sigue viendo igual, pero
no sale en «Solo hoy» hasta que su negocio le diga qué día es.

### 2. «Solo hoy» es lo que ocurre hoy

Lo de un día, el día que es; lo de cada semana, los días que toca. Lo de
varios días seguidos —una temporada— se ve en la portada, en el perfil, en
su categoría y en la nueva página `/promociones`, pero **nunca** en «Solo
hoy», ni siquiera su último día.

«Hoy» incluye lo que empezó anoche y sigue en marcha: la noche del viernes
de 21:00 a 02:00 está en «Solo hoy» a las 00:30 del sábado.

### 3. Una publicación de un día acaba cuando acaba lo que anuncia

Para `day`, `ends_at` lo calcula un trigger de la base de datos (el día más
la hora más la duración, o la medianoche si es de todo el día). Así nada de
un día se queda a la vista cuando ya pasó, la escriba quien la escriba, y
ocupa su hueco del plan Gratis justo hasta entonces. El trigger se llama
`posts_horario_fija_el_fin` para dispararse antes que
`posts_limites_del_plan`, que mira `ends_at`: los BEFORE van por orden
alfabético.

### 4. Lo de cada semana es una fila, no una por semana

Una promoción de los martes es **una** publicación con `weekdays = {2}`. Qué
día toca lo calcula la aplicación. Se descartó crear una copia cada martes
con una tarea programada: habría que moderar cada copia, cada una ocuparía
un hueco del plan, editar la promoción no cambiaría las ya creadas, y si la
tarea fallaba un martes, ese martes no había promoción.

### 5. La agenda se calcula en un solo sitio

`src/features/posts/agenda.ts` responde «¿ocurre hoy?», «¿en qué momento
está?» y «¿cómo se dice?». Es pura: la usan la consulta de «Solo hoy», la de
la portada, cada tarjeta en el servidor, el aviso en vivo en el navegador y
el archivo de calendario. La base de datos acota con dos consultas (las de
un día por fecha, las semanales por día de la semana) y la aplicación decide
el resto con la misma función que pinta el aviso: si las dos reglas
estuvieran escritas en dos sitios, un día dirían cosas distintas.

### 6. El aviso: cuatro momentos, con colores que ya significaban eso

| Momento          | Cuándo                 | Cómo se ve                                   |
| ---------------- | ---------------------- | -------------------------------------------- |
| Empieza pronto   | Falta una hora o menos | Brasa, la chispa latiendo, tarjeta encendida |
| Ahora mismo      | Está pasando           | El verde de «abierto», «hasta las 8:00»      |
| Hoy, todo el día | Sin hora               | La chispa roja de «termina hoy»              |
| Más tarde        | Falta más de una hora  | La hora y cuánto falta                       |

Ningún color nuevo y ningún gesto nuevo: brasa ya era «pronto» en los
horarios («cierra pronto»), el verde ya era «se puede ir», el rojo sigue
siendo «termina hoy» y el latido de la chispa sigue siendo lo único que se
mueve, ahora también en lo que está a punto de empezar. Son las variantes
`pronto` y `ahora` de `Badge`.

El aviso se actualiza solo cada 30 segundos, sin recargar: lo que a las
16:59 dice «Hoy a las 6:00 p. m.» a las 17:00 dice «Empieza en 1 hora» y
la tarjeta se enciende (`data-momento` y `:has()` en `globals.css`, sin
estado compartido). La pantalla, además, se vuelve a pedir al servidor
cuando alguien regresa a ella tras tres minutos fuera (`RefrescarAlVolver`),
nunca mientras se lee.

### 7. La pantalla es la agenda del día

**Empieza pronto → Ahora mismo → Más tarde**, y debajo **Mañana**: lo que ya
está anunciado para el día siguiente, que es la razón para volver. La
sección «Promociones activas» sale de aquí y pasa a `/promociones`. Al
final, una llamada a los negocios para que publiquen lo de hoy.

El tope por negocio sube a **tres** en `/hoy` (la pantalla es suya) y se
queda en dos en la franja de la portada. Se aplica sobre la lista ya
ordenada, así que quien tiene más se queda con lo más urgente.

### 8. «Añadir a mi calendario»

Lo que tiene día (o días) lleva un botón que descarga un `.ics` estándar,
con aviso una hora antes (a las 8 de la mañana si es de todo el día). Lo
semanal va como serie. Es la única alerta que llega **sin tener la web
abierta**, y no necesita notificaciones propias, cuentas ni guardar nada. Lo
sirve `/api/calendario/[id]` con el cliente anónimo, así que solo existe
para lo que ya es público.

## Alternativas descartadas

- **Seguir con «lo que termina hoy» y añadir solo la hora.** Dejaba la
  promoción de un mes en «Solo hoy» su último día, que es justo lo que el
  dueño dijo que no tenía sentido.
- **Deducir «de un día» de las fechas** (empieza y acaba el mismo día). Se
  equivocaría con un evento de 21:00 a 02:00 y no sirve para lo semanal. Que
  el negocio diga qué es cuesta un clic y no se equivoca.
- **Notificaciones del navegador.** Necesitan un _service worker_, permiso
  explícito y guardar suscripciones: un problema que el `.ics` resuelve sin
  nada de eso.

## Consecuencias

- Las publicaciones anteriores no salen en «Solo hoy» hasta que se editen y
  se les diga cuándo son. Hoy son tres.
- Una semanal sin fecha «hasta» ocupa su hueco del plan Gratis siempre, como
  cualquier publicación sin caducidad.
- El rojo chispa sigue significando «termina hoy»; en «Solo hoy» lo lleva lo
  que vale todo el día, que es exactamente eso.

## Pendiente, a propósito

- **Saltarse un día de una semanal** (el martes que es festivo). Hoy hay que
  pasarla a borrador ese día. Una lista de fechas excluidas lo resolvería
  cuando un negocio lo pida.
- **Un punto en la pestaña «Hoy»** de la barra de abajo cuando algo empieza
  pronto. Exigiría una consulta en cada página de la web.
