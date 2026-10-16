# 0038 — Una puerta para el negocio y una sola agenda: sin «Entrar» ni «Promociones»

**Fecha:** 2026-10-15 · **Estado:** aceptada · **Fase:** prelanzamiento · **Modifica:** [0030](0030-solo-hoy-es-lo-que-ocurre-hoy.md) y [0037](0037-la-hoja-de-hoy.md)

## Contexto

Después del rediseño «la hoja de hoy» (ADR 0037), el dueño señaló dos
pestañas que confundían al visitante:

- **«Soy un negocio» y «Entrar», una al lado de la otra.** Las dos son para
  el dueño de un negocio: el visitante no necesita cuenta para nada. Ya se
  había decidido así el 2026-10-04 (sección 4 del prelanzamiento en el
  ROADMAP: «para ver lo que hay no hace falta cuenta»), pero «Entrar» seguía
  en la cabecera del ordenador y en la barra de abajo del móvil. A quien
  llega a mirar le dice que hay algo detrás de una cuenta.
- **«Promociones» al lado de «Solo hoy».** El ADR 0030 sacó las promociones
  de «Solo hoy» a una página propia. Para quien mira, las dos responden a la
  misma pregunta —qué hay hoy en la ciudad— y dos pestañas para lo mismo
  hacen dudar en cuál tocar.

## Decisión

### 1. «Soy un negocio» es la única puerta del negocio

- La cabecera del ordenador pierde «Entrar»; queda «Soy un negocio», hacia
  `/para-negocios`. En el móvil ya era así.
- En la barra de abajo, sin sesión, el último hueco pasa de «Entrar» a
  **«Categorías»**, que es lo que el visitante sí usa. Con sesión sigue
  siendo «Cuenta». Con sesión, una categoría marca «Negocios», como antes;
  sin ella, `/login` no marca ninguna pestaña (`seccionDe`).
- Quien ya tiene cuenta entra desde `/para-negocios` («¿Tu negocio ya está
  aquí? Entra a tu panel», hacia `/mi-negocio`, que sin sesión pide entrar y
  vuelve al panel), o desde «Mis negocios» en el pie. `/login` sigue
  existiendo y funcionando igual.

### 2. Una sola agenda: fuera la página `/promociones`

- Fuera de la cabecera, del pie, de los atajos de la portada, del «Ver
  todas» de su sección en la portada, del sitemap y de los atajos de la web
  instalada (que pasan a ser Solo hoy, Negocios y Buscar).
- `/promociones` **redirige a `/hoy`** (permanente, en `next.config.ts`):
  estuvo en el sitemap y en los atajos de quien instaló la web.
- Lo que el ADR 0030 decidió sobre «Solo hoy» **no cambia**: sigue siendo lo
  que ocurre hoy. Una promoción de temporada sigue sin salir en «Solo hoy» y
  se ve en la portada (sección «Promociones»), en el perfil de su negocio, en
  su página propia y en su categoría.

## Alternativas descartadas

- **Juntar las promociones de temporada dentro de «Solo hoy».** Es
  justamente lo que el ADR 0030 deshizo: una promoción de un mes no es de
  hoy.
- **Dejar «Entrar» solo dentro del menú, o como icono.** Sigue diciendo
  al visitante que hay una cuenta que le falta, y «Soy un negocio» ya lleva
  al dueño a donde tiene que ir.
- **«Soy un negocio» también en la barra de abajo.** Ya está en la cabecera
  del móvil, a la vista: repetirlo sería otra vez dos botones para lo mismo.

## Consecuencias

- Un dueño con cuenta da un paso más para entrar (Soy un negocio → Entra a
  tu panel). Es el precio de no confundir a todos los demás, que son casi
  todos.
- La portada ya no tiene un «ver todas» de promociones: enseña hasta ocho,
  una por negocio. Si un día hay tantas que no caben, se decidirá cómo
  enseñarlas sin volver a una pestaña que compita con «Solo hoy».
