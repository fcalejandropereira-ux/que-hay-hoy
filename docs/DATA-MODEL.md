# Modelo de datos (conceptual)

> **Estado:** implementadas `profiles`, `platform_admins`, `categories`,
> `businesses`, `business_members`, `business_hours`, `products` y `posts`
> (marcadas con ✓). El resto sigue siendo un plan: fija el destino para que
> cada fase añada tablas sin contradecir a las anteriores.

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

| Tabla                | Para qué                                                                        |
| -------------------- | ------------------------------------------------------------------------------- |
| `categories` ✓       | Árbol de categorías — implementada, poblada en un solo nivel                    |
| `products`           | Producto de un negocio: nombre, precio, precio anterior, imagen, disponibilidad |
| `product_categories` | Relación N:M entre productos y categorías                                       |

Un **producto** es una entidad permanente del catálogo. Una **promoción** es
contenido temporal que puede referirse a un producto. Son cosas distintas:

- Producto: `Pizza familiar — $15`
- Promoción: `2x1 en pizza familiar, solo hoy`

No se mezclan en una misma tabla. Ver
[`decisions/0004-publicaciones-unificadas.md`](decisions/0004-publicaciones-unificadas.md).

---

## Contenido

| Tabla        | Para qué                                                      |
| ------------ | ------------------------------------------------------------- |
| `posts`      | Tabla central de publicaciones, con un campo de tipo          |
| `promotions` | Datos propios de una promoción (descuento, condiciones, cupo) |

Tipos de publicación: `promotion`, `product`, `announcement`, `event`.

Una sola tabla `posts` en lugar de cuatro tablas paralelas: el feed, los
guardados, los reportes y la analítica apuntan todos a `posts`, y añadir un
tipo nuevo no obliga a tocar esas consultas.

**La temporalidad es parte del diseño, no un añadido**: toda publicación tiene
`starts_at`, `ends_at` y estado. El concepto SOLO HOY de la Fase 5 es una
consulta sobre esos campos, no una tabla nueva.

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

| Tabla              | Para qué                                        |
| ------------------ | ----------------------------------------------- |
| `analytics_events` | Un único flujo de eventos de toda la aplicación |

Eventos previstos: `business_view`, `product_view`, `promotion_view`,
`post_view`, `follow_business`, `favorite_product`, `favorite_promotion`,
`share_post`, `whatsapp_click`, `phone_click`, `directions_click`, `search`,
`category_view`.

Un solo flujo alimenta tres cosas a la vez: el dashboard del negocio, la
métrica de intención comercial y, más adelante, las recomendaciones. Ver
[`decisions/0006-analytics-eventos-centralizados.md`](decisions/0006-analytics-eventos-centralizados.md).

La tabla crecerá rápido: se diseñará pensando en particionado por fecha y en
vistas materializadas para las métricas agregadas.

---

## Plataforma

| Tabla               | Para qué                                          |
| ------------------- | ------------------------------------------------- |
| `platform_admins` ✓ | Administradores de la plataforma — implementada   |
| `notifications`     | Avisos al usuario                                 |
| `reports`           | Reportes de contenido o de negocios, y moderación |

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
