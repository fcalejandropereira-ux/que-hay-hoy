# Supabase

Esquema, migraciones y configuración de la base de datos.

## Proyecto

| Dato       | Valor                  |
| ---------- | ---------------------- |
| Nombre     | `que-hay-hoy`          |
| Referencia | `yppodpymouneydmuqxtx` |
| Región     | `us-east-1`            |
| PostgreSQL | 17                     |
| Plan       | Gratuito               |

La región coincide con la región por defecto de Vercel (`iad1`), para que la
latencia entre el servidor de la aplicación y la base de datos sea mínima.

## Estado del esquema

| Objeto                      | Migración                          | Fase |
| --------------------------- | ---------------------------------- | ---- |
| `public.profiles`           | `...120000_auth_y_perfiles`        | 1    |
| `public.platform_admins`    | `...120000_auth_y_perfiles`        | 1    |
| Bucket `avatars`            | `...120000_auth_y_perfiles`        | 1    |
| Esquema `private`           | `...120200_esquema_privado`        | 1    |
| `public.categories`         | `...130000_categorias`             | 2    |
| `public.businesses`         | `...130100_negocios`               | 2    |
| `public.business_members`   | `...130100_negocios`               | 2    |
| `public.business_hours`     | `...130100_negocios`               | 2    |
| Buckets de logos y portadas | `...130200_storage_negocios`       | 2    |
| `public.products`           | `...140000_productos`              | 3    |
| `public.posts`              | `...140100_publicaciones`          | 3    |
| Buckets de imágenes         | `...140200_storage_contenido`      | 3    |
| Búsqueda de texto completo  | `...150000_busqueda`               | 4    |
| `public.product_categories` | `...150100_categorias_de_producto` | 4    |
| `public.businesses_near()`  | `...150200_cercania`               | 4    |
| `public.analytics_events`   | `...150300_eventos`                | 4    |
| `public.subscriptions`      | `...20260923120000_planes`         | 9    |

Extensiones habilitadas: `postgis` 3.3.7 y `unaccent`, ambas en el esquema
`extensions`. La búsqueda usa el texto completo que ya trae PostgreSQL: no hay
`pg_trgm` ni PGroonga, ver
[ADR 0015](../docs/decisions/0015-busqueda-texto-completo.md).

## Migraciones

El esquema se versiona como SQL en `migrations/`. Nunca se cambia el esquema a
mano desde el dashboard sin reflejarlo en una migración: el dashboard es para
mirar, no para modificar.

Las migraciones son **append-only**: una vez aplicada, no se edita. Si algo hay
que corregir, se añade otra encima. Por eso hay migraciones pequeñas de ajuste
(`endurecer_funciones`, `politicas_optimizadas`) en lugar de correcciones sobre
las originales.

```bash
npx supabase login                               # una sola vez
npx supabase link --project-ref yppodpymouneydmuqxtx

npx supabase migration new nombre_descriptivo    # crea el archivo SQL
npx supabase db push                             # aplica al proyecto remoto
npm run db:types                                 # regenera los tipos
```

## Aprobar un negocio

Desde la Fase 7 esto se hace en **`/admin/negocios`**, no con SQL. Cambiar
`status`, `is_verified` o `posts.is_hidden` sigue siendo imposible por la API
normal —`authenticated` no tiene el privilegio sobre esas columnas— y pasa por
las funciones `admin_review_business`, `admin_set_business_verified` y
`admin_set_post_hidden`, que comprueban quién llama en su primera línea y dejan
rastro en `moderation_actions`. Ver
[ADR 0020](../docs/decisions/0020-moderacion.md).

Lo único que sigue requiriendo la clave de servicio es **conceder el propio
rol de administrador**, y está bien que cueste:

```sql
insert into public.platform_admins (user_id, note)
values ('<uuid del usuario>', 'motivo');
```

## Datos de prueba

Ya no hay. `seed-dev.sql` creaba tres cuentas confirmadas y tres negocios
inventados para poder probar sin depender del correo; se borró del
repositorio al abrir al público, junto con los datos que había creado, con
`limpiar-datos-de-prueba.sql`.

El motivo: las contraseñas estaban escritas en el propio archivo y una de las
cuentas era administradora de la plataforma, con permiso para retirar
contenido de cualquier negocio.

Para probar en local, regístrate por el formulario normal.

## Reglas para cada migración

- Toda tabla nueva activa Row Level Security en la misma migración que la crea.
- Políticas explícitas para `SELECT`, `INSERT`, `UPDATE` y `DELETE`, y **una
  sola política permisiva por rol y acción**: varias se evalúan todas en cada
  consulta.
- Si una tabla tiene campos que decide la plataforma y no el usuario, no basta
  con RLS: hay que retirar el privilegio de esas columnas. Ver
  [ADR 0012](../docs/decisions/0012-privilegios-por-columna.md).
- Las funciones llevan `set search_path = ''` y referencias cualificadas.
- Los ayudantes que solo deben ejecutarse dentro de la base de datos van en el
  esquema `private`, no en `public`: `public` se publica como API REST. Desde
  la Fase 4 eso incluye, además de los ayudantes de RLS, los de búsqueda.
- Una función que expone la API se deja **SECURITY INVOKER**, que es el valor
  por defecto: así las políticas RLS de las tablas que lee siguen aplicándose.
  `SECURITY DEFINER` solo para ayudantes internos que la necesiten de verdad,
  como los que consultan `business_members` desde una política sobre esa misma
  tabla.
- Los parámetros que llegan de fuera se acotan dentro de la función
  (`limit least(greatest(coalesce(p_limit, 20), 1), 50)`): un límite sin tope
  es una forma barata de pedir la tabla entera.
- Las condiciones que no dependen de la fila se envuelven en un subselect
  (`(select private.is_platform_admin())`) para que se evalúen una vez por
  consulta y no una vez por fila.
- Índices para las columnas por las que se va a filtrar u ordenar, y también
  para las claves foráneas con `on delete set null` o `cascade`: borrar la
  fila referenciada recorre la tabla entera si no hay índice.
- La visibilidad de una tabla que cuelga de otra se delega con una subconsulta
  (`exists (select 1 from businesses b where b.id = business_id)`), que pasa
  por las políticas de la tabla padre. Así hay una sola definición de qué es
  visible, en vez de dos que puedan divergir.
- Después de aplicar, revisar los advisors de seguridad y de rendimiento.

### Un valor de enum no se puede usar en la misma transacción que lo crea

`alter type ... add value` funciona dentro de una transacción, pero el valor
nuevo **no puede usarse hasta que esa transacción confirme**. Si una migración
lo añade y otra sentencia suya lo referencia — en un CHECK, por ejemplo —,
falla. Hay que separarlo en dos migraciones.

### `nulls not distinct` en un índice único

Por defecto, dos nulos son distintos en un índice único, así que las filas con
columnas nulas nunca chocan entre sí. Para deduplicar sobre una clave que puede
llevar nulos hay que decirlo:

```sql
create unique index ... on tabla (a, b, c) nulls not distinct;
```

### Un CHECK que evalúa a NULL **pasa**

Es la trampa que más veces cuela datos incoherentes. `check (valor > 0)` con
`valor` a null da NULL, y PostgreSQL lo acepta. Si una rama de un CHECK exige
que haya un dato, hay que decirlo:

```sql
when 'percentage' then discount_value is not null and discount_value between 1 and 99
```

### Una tabla satélite se ata con una clave ajena compuesta

Para que una tabla que cuelga de otra solo exista para cierto tipo de fila
padre, no hace falta un trigger: basta una columna fijada por CHECK y una clave
ajena sobre el par. Ver
[ADR 0017](../docs/decisions/0017-promociones-tabla-satelite.md).

El precio es que PostgREST ve **dos** relaciones entre las dos tablas y
responde `PGRST201` al embeber. Hay que nombrar la relación en el `select`:
`promotion:promotions!promotions_post_id_fkey(...)`. El nombre de la
restricción pasa a ser parte del contrato: si se renombra, hay que cambiar las
consultas.

### La columna generada se evalúa con los privilegios de quien escribe

Si una columna generada llama a una función, **quien inserta la fila necesita
`execute` sobre esa función**, no el dueño de la tabla. Sin el GRANT, el INSERT
falla con un `42501 permission denied for function` que no menciona la columna
generada por ninguna parte. Es lo que obligó a conceder
`private.immutable_unaccent()` a `anon` y `authenticated`.

### Nota sobre inserciones en lote

PostgREST exige que todos los objetos de un array de inserción tengan
**exactamente las mismas claves**; si no, responde
`PGRST102 All object keys must match`. Al insertar varias filas hay que
rellenar con `null` las columnas que falten en alguna.

### Avisos de los advisors aceptados

Deliberados. Cualquier otro aviso hay que tratarlo como un problema real:

- `platform_admins` solo deja leer la fila propia (Fase 7). Antes no tenía
  ninguna política; ahora tiene una, y la diferencia es exactamente «¿soy
  administradora?» y nada más.
- `platform_admins.granted_by` no tiene índice: la tabla tendrá unas pocas
  filas y un índice ahí no aporta nada.
- Siete funciones aparecen como SECURITY DEFINER ejecutables por
  `authenticated` (WARN): las tres `business_audience_*` de la Fase 6 y las
  cuatro `admin_*` de la Fase 7. Es intencionado en los dos casos y es la
  única forma de hacer lo que hacen: exponer agregados sin exponer filas, y
  escribir columnas cuyo privilegio no se le puede dar al rol entero sin
  dárselo a todos los usuarios. Lo que las hace seguras está en el
  [ADR 0019](../docs/decisions/0019-audiencia-agregada.md) y en el
  [ADR 0020](../docs/decisions/0020-moderacion.md). **Si alguien añade una
  función SECURITY DEFINER más, este aviso deja de ser rutina**: hay que
  comprobar que cumple esas propiedades —autorización en la primera línea,
  alcance acotado, nada de SQL dinámico— antes de aceptarlo.
- `promotions_post_id_post_type_fkey` aparece como clave ajena sin índice. No
  lo es en la práctica: `post_id` es la clave primaria y su índice único
  resuelve la búsqueda, con `post_type` como filtro sobre la única fila que
  puede coincidir. Comprobado con `EXPLAIN`; un índice `(post_id, post_type)`
  sería duplicar el que ya hay.
- Índices "sin usar": existen para cuando haya volumen real. Con un puñado de
  filas de prueba, PostgreSQL recorre la tabla entera porque es más rápido.
  Comprobado con `set enable_seqscan = off` que el índice GIN de búsqueda y el
  GiST de ubicación entran en el plan cuando el planificador los considera.

Ver [`../docs/SECURITY.md`](../docs/SECURITY.md) y
[`../docs/DATA-MODEL.md`](../docs/DATA-MODEL.md).
