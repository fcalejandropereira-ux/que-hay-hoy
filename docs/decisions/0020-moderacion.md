# 0020 — Moderar es escribir columnas que el dueño no puede tocar

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 7

## Contexto

Desde la Fase 2 el proyecto tiene una regla que ha funcionado bien: los campos
que decide la plataforma —`businesses.status`, `businesses.is_verified`— no se
le conceden a `authenticated`. RLS decide qué filas, no qué columnas, así que
lo único que impide de verdad que un negocio se apruebe a sí mismo es no tener
el privilegio (ADR 0012).

Esa regla tenía una consecuencia que hasta ahora no molestaba: **nadie** podía
escribir esas columnas por la API, ni siquiera un administrador. Aprobar un
negocio era una sentencia SQL a mano, documentada en el README. Con un solo
negocio de prueba se aguanta; con una ciudad, no.

El problema de fondo es que un administrador **no es un rol de base de datos**.
Es un usuario `authenticated` como cualquier otro, que además tiene una fila en
`platform_admins`. Los privilegios de columna se conceden por rol. Conceder
`update (status)` a `authenticated` para que puedan los administradores es
concedérselo a todos los usuarios de la plataforma, y dejar que lo único que
separe a un negocio de aprobarse sea una política. Eso es exactamente lo que el
ADR 0012 evitó.

## Decisión

Moderar pasa por cuatro funciones `SECURITY DEFINER` en `public`:

| Función                       | Qué hace                            |
| ----------------------------- | ----------------------------------- |
| `admin_review_business`       | cambia el estado y guarda el motivo |
| `admin_set_business_verified` | concede o retira la verificación    |
| `admin_set_post_hidden`       | retira o restituye una publicación  |
| `admin_resolve_report`        | cierra una denuncia                 |

Es la segunda excepción a la regla de dejar `SECURITY INVOKER` lo que expone la
API, y se acoge a las mismas garantías que el ADR 0019 exige, más una propia:

1. **La autorización es la primera línea del cuerpo.**
   `private.require_platform_admin()` aborta con un 42501 y, si no aborta,
   devuelve el uid para firmar la actuación. Está en un solo sitio para que la
   regla no pueda divergir entre funciones.
2. **Cada función hace una cosa acotada.** No reciben nombres de tabla ni de
   columna; reciben un uuid, un valor de enum y un texto.
3. **Nada de SQL dinámico.**
4. **Toda actuación deja rastro**, en `moderation_actions` y en la misma
   transacción que el cambio. No hay forma de cambiar un estado sin firmarlo.

Los advisors marcan las cuatro con el mismo WARN que las tres de la Fase 6. Es
correcto que lo hagan y se acepta a sabiendas, por lo mismo: la puerta es la
primera línea de la función, no el `GRANT`.

## La ocultación es una columna nueva, no el `status` del negocio

`posts.status` lo controla el negocio: borrador, publicada, archivada. Si
retirar una publicación se implementara escribiendo ahí, el negocio la volvería
a publicar en dos clics.

Por eso la retirada es `posts.is_hidden`, una columna que el equipo **ve pero
no escribe**, con `hidden_note` al lado para que sepa por qué. Es la misma
separación que ya existía entre `status` y `is_verified` en `businesses`.

Esto obligó a hacer algo que estaba pendiente: `posts` tenía el privilegio de
escritura por defecto sobre **todas** sus columnas. Al retirárselo para dejar
fuera `is_hidden`, se aprovechó para quitar también `id`, `created_at`,
`updated_at`, `created_by` y, en el UPDATE, `business_id`. Hasta esta migración,
quien creaba una publicación podía atribuírsela a otra persona.

## Retirar no es borrar

Una publicación retirada sigue en la tabla, su negocio la sigue viendo con el
motivo, y la decisión se deshace con un botón. Borrar contenido ajeno sin poder
revisarlo después convierte un error de moderación en algo irreparable.

Suspender un negocio tampoco necesita tocar su contenido: la visibilidad de
publicaciones, productos y horarios se delega en una subconsulta a
`businesses`, así que al salir el negocio del estado `approved` desaparece todo
lo suyo. Esa delegación se decidió en la Fase 2 por higiene y aquí se cobra
sola.

## Una denuncia apunta a un negocio o a una publicación, con claves ajenas de verdad

`content_reports` tiene `business_id` y `post_id`, las dos anulables, y una
restricción de que hay exactamente una:

```sql
check ((business_id is not null)::int + (post_id is not null)::int = 1)
```

La alternativa habitual es un par polimórfico `(target_type, target_id)`. Cuesta
una columna menos y a cambio pierde todo lo que hace útil una clave ajena: que
la base de datos garantice que el objetivo existe, y que el borrado arrastre.
Con dos columnas, denunciar algo que no existe es imposible por construcción.

Las dos ramas de ese CHECK son comparaciones `is not null`, que nunca son nulas,
así que no se puede escapar por el agujero de la Fase 5 (un CHECK que evalúa a
NULL pasa).

El antiduplicado es un índice único sobre `(reported_by, business_id, post_id)`
con **`nulls not distinct`**, por lo mismo que en la Fase 6: sin esa cláusula,
la columna del objetivo que no se usa es nula siempre y dos denuncias al mismo
negocio no chocarían nunca.

## Quién ve qué

- **Denunciar exige cuenta.** Una denuncia anónima no se le puede pedir a nadie
  que la explique, y sin ninguna identidad detrás la cola se llena de ruido.
- **Solo se puede denunciar lo que se puede ver.** La política de inserción
  comprueba la existencia del objetivo con subconsultas que pasan por las
  políticas de `businesses` y `posts`, así que nadie descubre qué hay ahí
  dentro probando identificadores.
- **Ni siquiera quien denuncia relee su denuncia.** Su contenido habla de
  terceros y no hay nada que devolver salvo la decisión, que se ve en el propio
  contenido.
- **El panel no enseña quién denunció.** Para decidir hace falta saber qué se
  denuncia y por qué, no de quién vino. El identificador queda en la fila.
- **La administración no ve borradores.** La rama que se le añadió a la política
  de `posts` exige `status = 'published'`. Moderar lo que un negocio todavía no
  ha enseñado a nadie no es moderar.

## Saber si una es administradora, sin poder preguntar por otra

`platform_admins` nació sin ninguna política y la función que la consulta vive
en `private`, que PostgREST no expone. Correcto para las políticas, pero la
aplicación no tenía forma de saber si debía enseñar el panel.

Exponer la función habría repetido el error que la Fase 1 corrigió: aceptaba un
uid cualquiera, o sea, era un buscador de administradores. La salida es una
política de SELECT limitada a la fila propia. Se puede preguntar «¿soy
administradora?» y nada más.

## Alternativas consideradas

- **Un rol de base de datos `admin`.** Es lo más limpio en Postgres puro, pero
  Supabase Auth emite el rol `authenticated` en el JWT; habría que gestionar la
  emisión de otro rol y perder el resto del andamiaje de Auth.
- **Conceder las columnas y confiar en una política.** Se lo daría a todos los
  usuarios. Deshace el ADR 0012.
- **La clave de servicio desde el servidor web.** Mete una credencial con
  permisos totales en la aplicación para algo que la base de datos resuelve
  sola, y deja la autorización en código en vez de en el motor.
- **Un solo `admin_moderate(tabla, columna, valor)` genérico.** Menos funciones
  y muchísima más superficie: cualquier fallo en el guardado sería un editor de
  la base de datos entero.

## Lo que queda abierto

- **No hay moderación de productos.** Suspender el negocio retira su catálogo
  entero, que es la herramienta contundente; la fina no existe todavía.
- **Nadie avisa al negocio.** El motivo está en su panel, pero enterarse exige
  entrar. Necesita notificaciones, que no existen.
- **El registro no dice el nombre de quién actuó**, solo si fuiste tú o alguien
  más del equipo: `profiles` solo deja leer la fila propia y abrirla a toda la
  administración es un permiso mayor que el que esta fase necesita.
- **Nada limita cuántas denuncias se envían.** El antiduplicado impide repetir
  la misma, no abrir muchas distintas. Es el mismo problema de frecuencia que
  la analítica, y se resuelve en el mismo sitio: el borde, en la Fase 8.
