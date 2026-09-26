# 0017 — La promoción es una publicación, y el esquema lo garantiza

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 5

## Contexto

El [ADR 0004](0004-publicaciones-unificadas.md) decidió en la Fase 0 que habría
una tabla central `posts` con un campo `type`, y que los datos propios de cada
tipo vivirían en tablas satélite «cuando lo justifiquen». La Fase 5 es la
primera que tiene que cumplir esa promesa.

Una promoción necesita seis datos que ninguna otra publicación usa: tipo de
descuento, valor, precio promocional, condiciones, código y unidades. Ponerlos
en `posts` dejaría seis columnas nulas en el 75 % de las filas.

## Decisión

`promotions` es una tabla satélite con `post_id` como clave primaria. Los
campos comunes — título, texto, imagen, `starts_at`, `ends_at`, estado — siguen
en `posts`.

La consecuencia buena es la que se buscaba desde la Fase 0: una promoción
aparece en el feed, se busca, caduca y se modera **sin escribir una línea nueva
de código**, porque para todo eso es una publicación como las demás.

## Lo que costó decidir: cómo garantizar que solo cuelgue de una promoción

Una clave ajena simple a `posts(id)` deja pasar una fila de `promotions`
colgada de una novedad. Hacía falta algo más.

**Lo elegido: una clave ajena compuesta.**

```sql
post_type public.post_type not null default 'promotion',
constraint promotions_solo_promociones check (post_type = 'promotion'),
foreign key (post_id, post_type) references public.posts (id, type)
```

Garantiza tres cosas de una vez, y ninguna hay que comprobarla en la
aplicación:

1. la publicación existe,
2. es de tipo `promotion`,
3. **y no se le puede cambiar el tipo mientras tenga condiciones asociadas**.

`post_type` no es un dato del negocio sino maquinaria de integridad, así que se
le retira el privilegio de escritura igual que a los campos de moderación
([ADR 0012](0012-privilegios-por-columna.md)). El `default` la rellena.

**Lo descartado: un trigger.** Habría necesitado dos, no uno: uno sobre
`promotions` para comprobar el tipo al insertar, y otro sobre `posts` para
impedir que el tipo cambie después. El segundo es justo el que se olvida, y
sin él el esquema admite una novedad con un 20 % de descuento colgando.

## Consecuencias

- **El orden de las escrituras deja de ser arbitrario.** Al dejar de ser
  promoción hay que borrar la fila satélite _antes_ de cambiar el tipo; al
  pasar a serlo, _después_. Está comprobado que el orden contrario falla con un
  `23503`, y `updatePostAction` lo respeta.
- **PostgREST necesita que se le desambigüe.** `promotions` queda con dos
  claves ajenas hacia `posts` — la simple y la compuesta — y el embebido
  responde `PGRST201` si no se le dice cuál usar. Las consultas nombran la
  relación: `promotions!promotions_post_id_fkey`. Se elige la simple porque es
  la que declara uno a uno; con la compuesta el embebido devolvería un array.
- **Un aviso de los advisors que no hay que atender.** La clave compuesta
  aparece como «clave ajena sin índice». No lo es en la práctica: `post_id` es
  la clave primaria, su índice único resuelve la búsqueda y `post_type` queda
  como filtro sobre la única fila que puede coincidir. Comprobado con `EXPLAIN`.
- Los CHECK por tipo de descuento llevan un `is not null` explícito en cada
  rama. **No es redundante: un CHECK que evalúa a NULL pasa**, y sin él una
  promoción «del 20 %» con el porcentaje vacío se publicaría igual.
- No hay contador de canjes. `stock` lo declara el negocio y se muestra, pero
  canjear necesita un flujo que no existe todavía y una columna que nadie
  incrementa miente peor que no tenerla.

## Nota del 2026-09-25: los datos de la oferta nunca se guardaron

La revisión general encontró que **ninguna promoción había guardado nunca su
descuento, su código ni sus condiciones**. La publicación se creaba; la fila
de `promotions`, no.

La causa no estaba en este diseño sino en cómo lo escribía la aplicación.
`syncPromotion` usaba un `upsert`, y PostgREST lo traduce a
`INSERT … ON CONFLICT (post_id) DO UPDATE SET post_id = excluded.post_id, …`.
La migración concede `INSERT` sobre `post_id` pero no `UPDATE` —con razón: una
oferta no se muda de publicación—, y Postgres rechaza la sentencia entera
con `42501 permission denied for table promotions`. El error se traducía a un
mensaje genérico y no se registraba en ningún sitio.

Reproducido en SQL con la cuenta de un negocio: el `upsert` falla; el mismo
guardado sin tocar `post_id` funciona. Arreglado en la aplicación, sin tocar el
esquema: se actualiza la fila y, si no existía, se inserta. Y si aun así falla
al crear, la publicación se deshace para que no quede una promoción a medias.

**Regla que se lleva a `CLAUDE.md`:** nada de `upsert` de PostgREST sobre una
tabla con privilegios de `UPDATE` por columna.
