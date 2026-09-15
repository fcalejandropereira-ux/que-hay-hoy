# 0021 — El borde era el sitio equivocado para limitar la escritura

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 8

## Contexto

Las Fases 4 y 6 dejaron anotada la misma deuda, con las mismas palabras:
«limitar la frecuencia en el borde», y la marcaron como obligatoria antes de
que la Fase 9 pudiera facturar por las métricas de audiencia.

Al ir a implementarlo, la primera comprobación tumbó el plan. Veinticinco
peticiones anónimas directas a PostgREST, usando solo la clave publicable —que
está en el HTML de cualquier página— subieron la audiencia de un negocio de
**16 personas a 41**:

```
antes:  {"personas":16,...}
25 peticiones rotando el uuid: aceptadas 25, rechazadas 0
después: {"personas":41,...}
```

Ninguna de esas peticiones pasó por la aplicación. Un límite puesto en el
proxy de Next.js, o una regla de firewall en Vercel, no habría visto **ni
una**.

El diagnóstico anterior era incorrecto: el problema no era la frecuencia, era
que `anon` podía escribir en absoluto. Y la frecuencia no se puede limitar allí
donde el atacante no pasa.

## Decisión

La escritura de analítica y de denuncias exige un secreto que solo tiene el
servidor. Viaja en la cabecera `x-qhh-write`, que se añade en la fábrica del
cliente de servidor (`src/lib/supabase/server.ts`) y que el navegador no ve
nunca. La política RLS de las dos tablas lo exige mediante
`private.trusted_writer()`.

Exigirlo no cerró ningún camino legítimo, y eso se comprobó antes de hacerlo:
toda la escritura ya salía del servidor —`recordEvent` corre en un Server
Component y el endpoint de contacto es un Route Handler— y en todo el código
**no hay ni un solo uso del cliente de navegador**.

La clave publicable sigue siendo pública, como debe: la seguridad de la lectura
es RLS. Lo que cambia es que ahora «tener la clave» ya no basta para escribir.

## Por qué una cabecera y no una firma

Se consideró firmar cada evento con HMAC sobre el `session_id`, usando la
`pgcrypto` que ya está instalada. Da lo mismo en seguridad —ambas cosas se
reducen a «¿tienes el secreto?»— y cuesta más piezas: derivar, transportar y
verificar. Un token estático en una cabecera dice exactamente lo que queremos
decir, que es «esta escritura viene de nuestro servidor».

## Por qué no la clave de servicio

Era la vía obvia: que el servidor escriba con `service_role` y listo. Es
precisamente la alternativa que el [ADR 0019](0019-audiencia-agregada.md) ya
rechazó, y por buenas razones: esa clave ignora RLS entera. El servidor web
pasaría a tener permiso para leer el perfil de cualquier usuario y escribir
cualquier tabla, a cambio de resolver una escritura de bajo riesgo. El secreto
de esta decisión no concede **nada** por sí mismo: sin él no se puede escribir,
pero con él tampoco se puede hacer nada que la política no permitiera ya.

## Falla cerrada, y se nota

`private.trusted_writer()` devuelve falso si la cabecera no viene, si
`request.headers` no está definido —porque no se llegó por PostgREST— o si el
secreto no está puesto. Ningún camino raro acaba en «pasa».

El riesgo nuevo es el contrario: que el secreto del servidor y el de la base de
datos dejen de coincidir y la analítica se quede muda sin que nadie se entere.
Por eso se corrigió algo que ya estaba mal: `recordEvent` envolvía el insert en
un `try/catch` vacío, pero `insert()` **no lanza** —devuelve el error— así que
ese `catch` no tragaba nada, solo lo parecía. Ahora se mira el error: el
duplicado sigue en silencio, porque es el caso normal, y cualquier otro se
escribe en el registro del servidor. Comprobado arrancando con un secreto
equivocado:

```
[analytics] evento descartado (42501): new row violates row-level security policy
```

## Lo que esto arregla y lo que no

**Arregla** que cualquiera con la clave publicable pueda fabricar audiencia. Es
lo que hacía que los números no fueran defendibles.

**No arregla** que alguien conduzca la aplicación en bucle rotando la cookie de
visitante. Pero el coste cambia de orden: antes era una petición barata a
PostgREST por persona falsa; ahora es una carga de página completa por persona
falsa, contra nuestro servidor, y eso se ve en las métricas del despliegue.

Acotar **eso** sí es trabajo del borde, y sí es configuración del despliegue y
no código: una regla de frecuencia por IP en el firewall de Vercel. Es lo único
que queda del plan original, ya en su sitio correcto y con su alcance correcto:
**control de coste y de abuso, no integridad de la métrica.** La integridad la
resuelve esta decisión.

## Rotar el secreto

Cambiar la fila `write_token` de `private.app_secrets` y la variable
`QHH_WRITE_TOKEN` del despliegue, en ese orden. Entre las dos cosas se pierden
eventos; no se corrompe nada. Cada proyecto de Supabase necesita el suyo: el
valor que trae la migración es de desarrollo y no sirve para producción.
