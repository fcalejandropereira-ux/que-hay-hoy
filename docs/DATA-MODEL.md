# Modelo de datos (conceptual)

> **Estado:** implementadas `profiles`, `platform_admins`, `categories`,
> `businesses`, `business_members`, `business_hours`, `products`, `posts`,
> `product_categories`, `promotions`, `analytics_events`, `content_reports` y
> `moderation_actions` (marcadas con ✓). El resto sigue siendo un plan: fija el
> destino para que cada fase añada tablas sin contradecir a las anteriores.

Las tablas se crearán como migraciones SQL en `supabase/migrations/`, cada una
con RLS activado desde su creación.

---

## Mapa general

```
auth.users (Supabase)
     │ 1:1
     ▼
  profiles ──< user_interests >── categories
     │                                 │
     │ N:M vía business_members        │
     ▼                                 │
  businesses ──────────────────────────┤
     │  │  │                           │
     │  │  └── business_hours          │
     │  │                              │
     │  └────< products >── product_categories
     │             │
     │             ▼
     └──────────< posts >── (promotion | product | announcement | event)
                   │
                   ▼
            analytics_events
```

---

## Usuarios

| Tabla              | Para qué                                                  |
| ------------------ | --------------------------------------------------------- |
| `profiles` ✓       | Perfil del usuario, 1:1 con `auth.users` — implementada   |
| `user_preferences` | Ajustes: notificaciones, radio de búsqueda, ciudad activa |
| `user_interests`   | Categorías que le interesan; alimenta las recomendaciones |

El trigger `handle_new_user` crea `profiles` al registrarse el usuario, para que nunca exista
un usuario autenticado sin perfil.

---

## Negocios

| Tabla                | Para qué                                                                                            |
| -------------------- | --------------------------------------------------------------------------------------------------- |
| `businesses` ✓       | El negocio: nombre, slug, descripción, logo, portada, contacto, dirección, ubicación — implementada |
| `business_members` ✓ | Qué usuarios administran qué negocio, y con qué rol — implementada                                  |
| `business_hours` ✓   | Tramos horarios por día; varios tramos permiten cerrar al mediodía — implementada                   |

Dos conceptos **independientes**, y esto es deliberado:

- **Estado**: `pending`, `approved`, `rejected`, `suspended`. Controla la
  visibilidad pública.
- **Verificación**: booleano aparte. Un negocio puede estar `approved` sin
  estar verificado, o verificado y luego suspendido. Mezclarlos en un solo
  campo obligaría a migrar datos en cuanto apareciera la insignia de
  verificado.

`business_members` con rol (`owner`, `manager`, `editor`) es la única vía de
autorización sobre un negocio. Ver
[`decisions/0003-usuarios-y-negocios.md`](decisions/0003-usuarios-y-negocios.md).

---

## Catálogo

| Tabla                  | Para qué                                                                                       |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| `categories` ✓         | Árbol de categorías — implementada, poblada en un solo nivel                                   |
| `products` ✓           | Producto de un negocio: nombre, precio, precio anterior, imagen, disponibilidad — implementada |
| `product_categories` ✓ | Relación N:M entre productos y categorías — implementada                                       |

Un producto puede estar hasta en **tres** categorías, y no tienen por qué
coincidir con la de su negocio: una tienda de barrio que vende pan aparece en
panaderías. El tope lo impone un trigger, no solo el formulario.

Un **producto** es una entidad permanente del catálogo. Una **promoción** es
contenido temporal que puede referirse a un producto. Son cosas distintas:

- Producto: `Pizza familiar — $15`
- Promoción: `2x1 en pizza familiar, solo hoy`

No se mezclan en una misma tabla. Ver
[`decisions/0004-publicaciones-unificadas.md`](decisions/0004-publicaciones-unificadas.md).

---

## Contenido

| Tabla          | Para qué                                                                     |
| -------------- | ---------------------------------------------------------------------------- |
| `posts` ✓      | Tabla central de publicaciones, con un campo de tipo — implementada          |
| `promotions` ✓ | Datos propios de una promoción (descuento, condiciones, cupo) — implementada |

Tipos de publicación: `promotion`, `product`, `announcement`, `event`.

Una sola tabla `posts` en lugar de cuatro tablas paralelas: el feed, los
guardados, los reportes y la analítica apuntan todos a `posts`, y añadir un
tipo nuevo no obliga a tocar esas consultas.

**La temporalidad es parte del diseño, no un añadido**: toda publicación tiene
`starts_at`, `ends_at` y estado, que dicen cuándo se **ve**. Desde el
2026-09-28 tiene además cuándo **pasa**: `schedule` (`range` varios días,
`day` un día, `weekly` cada semana), `occurs_on`, `weekdays` (0 = domingo),
`time_start` y `duration_minutes`. SOLO HOY es lo que ocurre hoy según esos
campos, y para `day` la base de datos calcula `ends_at`. Una promoción de
cada semana es una sola fila. Ver
[`decisions/0030-solo-hoy-es-lo-que-ocurre-hoy.md`](decisions/0030-solo-hoy-es-lo-que-ocurre-hoy.md),
que sustituye al [0018](decisions/0018-solo-hoy.md).

`promotions` es la primera tabla satélite. Cuelga de `posts` con `post_id`
como clave primaria y una **clave ajena compuesta** `(post_id, post_type)` que
garantiza que solo exista para publicaciones de tipo promoción y que a esas no
se les pueda cambiar el tipo mientras la tengan. Ver
[`decisions/0017-promociones-tabla-satelite.md`](decisions/0017-promociones-tabla-satelite.md).

Los cuatro tipos están activos desde la Fase 5. Los **eventos no tienen tabla
satélite**: ya tienen fecha, título, texto e imagen, y su sitio es la dirección
del negocio.

---

## Interacciones

| Tabla                 | Para qué                              |
| --------------------- | ------------------------------------- |
| `follows`             | Usuario sigue negocio                 |
| `favorite_businesses` | Negocios guardados                    |
| `favorite_products`   | Productos guardados                   |
| `favorite_posts`      | Publicaciones y promociones guardadas |

Tablas separadas por tipo, en vez de una tabla polimórfica: las claves foráneas
reales permiten que PostgreSQL garantice la integridad y simplifican RLS.

---

## Analytics

| Tabla                | Para qué                                                       |
| -------------------- | -------------------------------------------------------------- |
| `analytics_events` ✓ | Un único flujo de eventos de toda la aplicación — implementada |

Un solo flujo alimenta tres cosas a la vez: el dashboard del negocio, la
métrica de intención comercial y, más adelante, las recomendaciones. Ver
[`decisions/0006-analytics-eventos-centralizados.md`](decisions/0006-analytics-eventos-centralizados.md).

**Se registran hoy**: `search`, `business_view`, `category_view` (Fase 4);
`contact_click` y `today_view` (Fase 6).

El enum tiene exactamente esos tres y crece a medida que se instrumenten
pantallas. Un tipo de evento que existe pero que nadie escribe se convierte en
un cero engañoso en el panel de un negocio.

Previstos para fases siguientes: `product_view`, `post_view`,
`follow_business`, `favorite_product`, `share_post`.

Cada fila lleva `session_id`, un uuid aleatorio de una cookie propia que
permite contar **personas** en vez de recargas, y un índice único la
deduplica por sesión, tipo, sujeto y hora.

**Privacidad, que es lo que manda aquí**: la tabla no tiene política de SELECT.
Ninguna. Ni el público, ni un negocio sobre sus propios eventos, ni un usuario
sobre los suyos. `user_id` lo pone un trigger con `auth.uid()`: el cliente no
puede fijarlo.

Desde la Fase 6, un negocio ve su audiencia a través de tres funciones
agregadas SECURITY DEFINER, que son la única vía de lectura de esta tabla. Ver
[`decisions/0019-audiencia-agregada.md`](decisions/0019-audiencia-agregada.md).

La tabla crecerá rápido: se diseñará pensando en particionado por fecha y en
vistas materializadas para las métricas agregadas.

---

## Plataforma

| Tabla                  | Para qué                                            |
| ---------------------- | --------------------------------------------------- |
| `platform_admins` ✓    | Administradores de la plataforma                    |
| `content_reports` ✓    | Avisos del público sobre un negocio o publicación   |
| `moderation_actions` ✓ | Registro firmado de lo que decide la administración |
| `notifications`        | Avisos al usuario — pendiente                       |

**`content_reports`** apunta a un negocio **o** a una publicación con dos
claves ajenas anulables y un CHECK de "exactamente una", en vez de un par
polimórfico `(tipo, id)`: cuesta una columna y a cambio la base de datos
garantiza que el objetivo existe y arrastra el borrado. `reported_by` lo pone
el servidor y no está en el GRANT de inserción. Solo la administración lee la
tabla; ni siquiera quien denunció.

**`moderation_actions`** solo lo escriben las funciones `admin_*`, en la misma
transacción que el cambio. `actor_id` no arrastra el borrado de la cuenta: un
registro de auditoría que desaparece con quien lo generó no sirve de nada.

Ver [`decisions/0020-moderacion.md`](decisions/0020-moderacion.md).

---

## Geografía

`businesses` guarda su ubicación como `geography(Point, 4326)` de PostGIS con
índice GiST, y expone `latitude` y `longitude` como columnas generadas para que
la aplicación no tenga que interpretar el formato binario. Ver
[`decisions/0005-geolocalizacion.md`](decisions/0005-geolocalizacion.md) y
[`decisions/0013-coordenadas.md`](decisions/0013-coordenadas.md).

Hoy la ciudad es una constante en `src/config/site.ts`. Cuando llegue la
expansión geográfica (Fase 12) se convertirá en una tabla `cities` y las
entidades apuntarán a ella. Ninguna consulta debe asumir "San Miguel" de forma
implícita.

---

## Convenciones

- Claves primarias `uuid` generadas por la base de datos.
- `created_at` y `updated_at` con `timestamptz` en todas las tablas.
- Nombres de tabla en plural y en inglés; nombres de columna en `snake_case`.
- Enumerados como tipos `enum` de PostgreSQL cuando el conjunto de valores es
  cerrado y estable (estado de negocio, tipo de publicación, rol de miembro).
- Borrado lógico (`deleted_at`) solo donde haga falta conservar histórico.
