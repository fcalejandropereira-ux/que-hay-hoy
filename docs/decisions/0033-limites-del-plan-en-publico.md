# 0033 — Los límites del plan Gratis, a la vista de quien no tiene cuenta

**Fecha:** 2026-10-03 · **Estado:** aceptada · **Fase:** prelanzamiento

## Contexto

La página `/para-negocios` enseña los planes antes de registrarse: un dueño
quiere saber qué incluye Gratis antes de dar su correo. Los límites (3
publicaciones vigentes, 1 promoción, 10 productos, 7 días de audiencia)
están escritos una sola vez, en `private.plan_limit()` (ADR 0025), y la regla
es que la aplicación no los repita.

`private.plan_limit()` solo la puede ejecutar `authenticated`, y el visitante
de esa página es `anon`.

## Decisión

Una función nueva, **`public.free_plan_limits()`**: sin parámetros, devuelve
una fila con los cuatro límites del plan Gratis leyendo de
`private.plan_limit()`. Es `SECURITY DEFINER` y se concede a `anon` y
`authenticated`.

Es un caso nuevo de `SECURITY DEFINER` fuera de los del `CLAUDE.md`, y por
eso este ADR. Se descartaron:

- **Dar a `anon` el esquema `private` y `plan_limit()`.** Abre un esquema
  entero para leer cuatro constantes.
- **Escribir los números en la página.** El día que cambie un límite, la
  página prometería un cupo que el trigger niega.

No hay nada que autorizar: son los precios del escaparate. La función no
recibe nada, no toca ninguna tabla y no tiene SQL dinámico.

## Consecuencias

- Cambiar un límite sigue siendo cambiar `private.plan_limit()`, y la página
  pública, el panel y los triggers lo ven a la vez.
- Si la consulta falla, la página describe Gratis sin cifras en vez de
  romperse.
