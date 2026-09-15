# Roadmap

El producto se construye por fases. Cada fase se implementa, se prueba y se
verifica que no rompe lo anterior antes de empezar la siguiente.

| Fase  | Contenido                                            | Estado        |
| ----- | ---------------------------------------------------- | ------------- |
| **0** | Fundación y arquitectura                             | **Terminada** |
| **1** | Auth, usuarios, perfiles y onboarding                | **Terminada** |
| **2** | Negocios, perfiles de negocio y panel de negocio     | **Terminada** |
| **3** | Productos, catálogo y publicaciones                  | **Terminada** |
| **4** | Descubrimiento: Home, categorías y búsqueda          | **Terminada** |
| **5** | Promociones, ofertas y contenido temporal (SOLO HOY) | **Terminada** |
| 6     | Analytics                                            | Siguiente     |
| 7     | Admin y moderación                                   | Pendiente     |
| 8     | Lanzamiento MVP y validación real                    | Pendiente     |
| 9     | Monetización                                         | Pendiente     |
| 10    | Recomendaciones avanzadas                            | Pendiente     |
| 11    | IA                                                   | Pendiente     |
| 12    | Expansión geográfica                                 | Pendiente     |

---

## Fase 0 — Fundación (terminada)

Proyecto Next.js 16 con TypeScript estricto, Tailwind v4 y shadcn/ui;
estructura por capas y por dominios; integración con Supabase; variables de
entorno validadas; landing, 404 y `/api/health`; linting, formato y tipos;
documentación de arquitectura, seguridad, modelo de datos y ADRs.

---

## Fase 1 — Auth y perfiles (terminada)

`profiles` creada por trigger, RLS sobre la propia fila, `platform_admins` y
`private.is_platform_admin()`, bucket `avatars`. Registro, login, logout,
recuperación y cambio de contraseña, confirmación por correo, onboarding y
perfil editable.

Aplazado: los intereses del usuario, que dependen de `categories`.

---

## Fase 2 — Negocios (terminada)

**Base de datos**

- `categories`, con jerarquía prevista (`parent_id`) y 18 categorías sembradas.
- `businesses`, con estado y verificación independientes, PostGIS para la
  ubicación y slug generado por trigger a partir del nombre.
- `business_members`: la pertenencia que autoriza todo lo demás. Quien registra
  el negocio queda como propietario por trigger.
- `business_hours` por tramos, para poder cerrar al mediodía.
- Buckets `business-logos` y `business-covers`.

**Aplicación**

- Alta de negocio con lo mínimo: nombre, categoría y dirección.
- Panel del negocio con su estado explicado, edición de datos y horarios.
- Perfil público con logo, portada, categoría, descripción, horarios y botones
  de contacto (WhatsApp, llamar, cómo llegar, web, redes).
- Directorio público con filtro por categoría.

**Decisiones tomadas en esta fase**

- El alta pide solo tres campos; el resto se completa desde el panel. Menos
  fricción para que un negocio entre.
- Los negocios nacen `pending` y solo los ve su equipo. Aprobarlos es una
  sentencia SQL documentada hasta que exista el panel de administración
  (Fase 7).
- Las categorías admiten jerarquía en el esquema, pero se siembran en un solo
  nivel.
- Privilegios por columna para los campos de moderación, ver
  [ADR 0012](decisions/0012-privilegios-por-columna.md).
- Coordenadas con columnas derivadas y captura manual, ver
  [ADR 0013](decisions/0013-coordenadas.md).

**Aplazado a propósito**

- **Gestión de equipo.** El esquema y las políticas ya permiten varios
  miembros con rol, pero no hay pantalla para invitar: hace falta un flujo de
  invitación por correo, y el correo todavía no está resuelto.
- **Mapa interactivo.** Las coordenadas se escriben a mano hasta la Fase 4.
- **Abierto ahora.** Los horarios se muestran, pero no se calcula si el
  negocio está abierto en este momento.

---

## Fase 3 — Productos y publicaciones (terminada)

**Base de datos**

- `products`: catálogo permanente del negocio, con precio, precio anterior,
  imagen, disponibilidad y destacado.
- `posts`: la tabla central de contenido, con tipo, temporalidad
  (`starts_at` / `ends_at`) y estado.
- Buckets `product-images` y `post-images`.

**Aplicación**

- Gestión del catálogo desde el panel: crear, editar y eliminar productos.
- Gestión de publicaciones, con estado visible de un vistazo: visible,
  programada, caducada o borrador.
- Perfil público con secciones de novedades y catálogo.

**Decisiones tomadas en esta fase**

- **Precio e imagen son opcionales.** Muchos negocios ofrecen servicios con
  precio a consultar; exigir una cifra haría que se inventen números o que no
  publiquen. Un producto sin precio se muestra como "Precio a consultar".
- **El precio anterior debe ser mayor que el actual**, con una restricción en
  la base de datos: si no lo es, no es un descuento.
- **Solo se pueden crear publicaciones de tipo novedad y producto destacado.**
  El enum incluye `promotion` y `event` desde el principio porque añadir un
  valor es trivial, pero su interfaz llega en la Fase 5.
- **El orden es por destacados y fecha**, no manual. Reordenar a mano pide
  arrastrar y soltar, que hoy no se justifica.
- **Las horas se interpretan en la zona de la ciudad**, ver
  [ADR 0014](decisions/0014-zona-horaria.md).

**Aplazado a propósito**

- **`product_categories`.** Estaba en el plan de esta fase, pero una tabla de
  unión que nadie escribe ni lee todavía es peso muerto. Llega en la Fase 4,
  con los filtros del descubrimiento que la necesitan.
- **Reordenar el catálogo a mano.**
- **Borrado de imágenes antiguas** al reemplazar la de un producto: se
  conservan en el bucket. Con volumen real habrá que limpiarlas.

---

## Fase 4 — Descubrimiento (terminada)

**Base de datos**

- Búsqueda de texto completo: columnas `search_vector` generadas en
  `businesses` y `products`, con pesos por campo e índice GIN, y las funciones
  `search_businesses()` y `search_products()`. Ver
  [ADR 0015](decisions/0015-busqueda-texto-completo.md).
- `businesses_near()`: cercanía real con PostGIS, sobre el índice GiST que
  existía desde la Fase 2 sin usarse.
- `product_categories`: un producto puede estar hasta en tres categorías,
  distintas de la de su negocio.
- `analytics_events`: el flujo central de eventos, sin política de lectura.

**Aplicación**

- Home de verdad: qué hay vigente ahora en la ciudad, buscador, categorías y
  negocios nuevos.
- `/buscar`: negocios, productos y categorías que coinciden.
- `/categorias` y `/categorias/[slug]`: cada categoría con lo que hay hoy, sus
  negocios y sus productos.
- `/negocios` con buscador y, si se concede la ubicación, ordenado por
  cercanía con la distancia a la vista.
- Clasificación de productos desde el panel del negocio.

**Decisiones tomadas en esta fase**

- **El Home ordena por vigencia y fecha.** Lo que está activo ahora, de lo más
  reciente a lo más antiguo. Se descartó ordenar por popularidad (no hay datos,
  y cuando los haya consagraría a quien llegó primero), al azar (recargar
  cambiaría el orden) y poner arriba a los verificados (verificar dice que el
  negocio es quien dice ser, no que su contenido sea mejor; mezclarlo convierte
  un sello de identidad en un puesto de pago encubierto).
- **Un tope de publicaciones por negocio en el feed.** Lo único que corrige la
  cronología: sin él, quien más publica se queda con la pantalla entera.
- **Texto completo de PostgreSQL, ni `pg_trgm` ni PGroonga.** Lo que ya estaba
  instalado resuelve el problema presente. Ver
  [ADR 0015](decisions/0015-busqueda-texto-completo.md).
- **Geolocalización a petición, sin librería de mapas.** Ver
  [ADR 0016](decisions/0016-ubicacion-del-visitante.md).
- **Se registran eventos desde ya**, aunque la explotación sea de la Fase 6:
  los datos que no se capturan hoy no se pueden analizar mañana. El enum tiene
  solo los tres eventos que de verdad se escriben.
- **El filtro por categoría sale de `/negocios`** y cada categoría tiene su
  pantalla. El enlace antiguo redirige en vez de romperse.

**Aplazado a propósito**

- **El selector de ubicación en mapa.** Es la deuda más importante que deja
  esta fase: mientras las coordenadas se escriban a mano, casi ningún negocio
  las tendrá y el listado por cercanía enseñará muy poco. Ver
  [ADR 0016](decisions/0016-ubicacion-del-visitante.md).
- **Tolerancia a erratas en el buscador.** `pg_trgm` se puede añadir encima
  como red de seguridad si resulta ser un problema real.
- **Paginación.** Los listados se acotan por límite. Con los volúmenes de una
  ciudad no hace falta todavía.
- **Deduplicación y limitación de frecuencia de eventos.** Obligatorio antes de
  que la Fase 6 enseñe estos números a un negocio.

---

## Fase 5 — Promociones y SOLO HOY (terminada)

**Base de datos**

- `promotions`: tabla satélite de `posts` con tipo de descuento, valor,
  condiciones, código y unidades. Una clave ajena compuesta garantiza que solo
  cuelgue de una publicación de tipo promoción y que a esa publicación no se le
  pueda cambiar el tipo mientras las tenga. Ver
  [ADR 0017](decisions/0017-promociones-tabla-satelite.md).

**Aplicación**

- Los cuatro tipos de publicación activos: promoción, novedad, producto
  destacado y evento.
- Formulario con los campos de la oferta, que aparecen solo cuando el tipo lo
  pide.
- `/hoy`: lo que termina hoy, de lo que menos queda a lo que más, y debajo las
  promociones que siguen en pie.
- Las tarjetas muestran la etiqueta del descuento, las condiciones, el código,
  las unidades y un aviso de "termina hoy a las..." cuando toca.
- Aviso en el Home, solo cuando hay algo que de verdad se acaba hoy.

**Decisiones tomadas en esta fase**

- **SOLO HOY es lo que se acaba, no lo que hay.** Ver
  [ADR 0018](decisions/0018-solo-hoy.md).
- **La integridad la garantiza el esquema, no un trigger ni la aplicación.**
  Ver [ADR 0017](decisions/0017-promociones-tabla-satelite.md).
- **Los eventos se activan sin tabla satélite.** Un evento ya tiene fecha de
  inicio, de fin, título, texto e imagen, y su sitio es la dirección del
  negocio. Una tabla `events` con aforo y entradas sería inventar un problema
  que nadie ha pedido todavía.
- **Sin contador de canjes.** `stock` lo declara el negocio y se muestra, pero
  canjear necesita un flujo que no existe.

**Aplazado a propósito**

- **Canjear una promoción**: el cliente la guarda, la enseña, el negocio la
  marca. Necesita identidad del cliente en el mostrador y es una fase entera.
- **Promociones ligadas a un producto del catálogo.** Hoy la promoción se
  describe con texto. Enlazarla a `products` permitiría calcular el precio
  final solo, pero obliga a decidir qué pasa cuando el producto cambia de
  precio o desaparece.
- **Avisar de que una promoción está a punto de caducar.** Necesita
  notificaciones, que no existen.

---

## Notas sobre fases posteriores

- La **Fase 6** consume la tabla de eventos, que ya existe y ya se escribe.
  Tendrá que medir `/hoy` aparte del Home: son dos intenciones distintas —
  descubrir y aprovechar — y mezclarlas daría un número que no significa nada.
  También le toca instrumentar las promociones, que esta fase dejó sin medir a
  propósito para no inventar tipos de evento que nadie escribe.
  Antes de enseñar un solo número a un negocio tiene que resolver dos cosas:
  deduplicar y limitar la frecuencia — cualquiera puede enviar eventos
  repetidos — y agregar, porque la privacidad exige que nunca se exponga la
  fila individual.
- La **Fase 7** debe sustituir la aprobación por SQL por un panel real.
- La **Fase 8** exige cerrar tres asuntos: un proveedor de correo real, activar
  la protección contra contraseñas filtradas en Supabase Auth y borrar los
  datos de prueba de `supabase/seed-dev.sql`.
- La **Fase 12** asume que la ciudad nunca se escribió a fuego en la lógica de
  negocio: hoy vive en `src/config/site.ts` y mañana en una tabla `cities`.
