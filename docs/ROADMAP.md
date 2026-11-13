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
| **6** | Analytics                                            | **Terminada** |
| **7** | Admin y moderación                                   | **Terminada** |
| 8     | Lanzamiento MVP y validación real                    | **En curso**  |
| 9     | Monetización                                         | **En curso**  |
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

## Fase 6 — Analytics (terminada)

**Base de datos**

- `session_id`: identidad anónima de visitante, de una cookie propia. Permite
  contar personas en vez de recargas.
- Índice único de deduplicación: la misma persona, el mismo evento y la misma
  hora escriben una fila.
- Dos tipos de evento nuevos, `contact_click` (con el método) y `today_view`.
- Tres funciones agregadas SECURITY DEFINER, única vía de lectura de
  `analytics_events`. Ver
  [ADR 0019](decisions/0019-audiencia-agregada.md).

**Aplicación**

- `/mi-negocio/[id]/audiencia`: personas que te vieron, personas que te
  contactaron, comparación con el periodo anterior, serie diaria y desglose por
  método de contacto. Periodos de 7, 30 y 90 días.
- Los botones de contacto del perfil público registran la pulsación.
- SOLO HOY se mide aparte del Home.
- Una tarjeta explica al negocio qué miden esos números y qué no.

**Decisiones tomadas en esta fase**

- **Se cuentan personas, no visitas.** No hay contador de visitas en ninguna
  pantalla: sería vanidad y además inflable con F5.
- **El propio equipo no cuenta** como audiencia de su negocio.
- **La deduplicación vive en el esquema**, no en la aplicación.
- **Excepción documentada a SECURITY INVOKER**: leer agregados sin exponer
  filas no se puede expresar con RLS.
- **Gráfica con CSS, sin librería.** Un valor por día, sin ejes ni
  interacción: no justifica una dependencia de visualización.
- **Solo se instrumenta lo que se puede afirmar.** Visitas al perfil y clics de
  contacto son hechos. Las impresiones de una publicación en un feed serían
  estimaciones, y no se miden.

**Aplazado a propósito**

- **Limitar la frecuencia en el borde.** Es lo único que queda entre estos
  números y alguien decidido a inflarlos. Obligatorio antes de facturar por
  ellos (Fase 9), y el sitio para hacerlo es el despliegue (Fase 8).
- **Impresiones por publicación.** Necesitan seguimiento de visibilidad en el
  navegador y una pantalla de detalle que hoy no existe.
- **Recorte por antigüedad.** La tabla tiene su índice por fecha listo, pero
  todavía no hay volumen que recortar.
- **Panel de la plataforma.** Las funciones ya admiten a un administrador; la
  pantalla es de la Fase 7.

---

## Fase 7 — Admin y moderación (terminada)

**Base de datos**

- `content_reports`: denuncias del público. Dos claves ajenas anulables y una
  restricción de "exactamente una", en vez de un par polimórfico. Antiduplicado
  con `nulls not distinct`.
- `moderation_actions`: registro de quién decidió qué, cuándo y por qué. Lo
  escriben solo las funciones `admin_*`, en la misma transacción que el cambio.
- `posts.is_hidden` y `posts.hidden_note`: retirar una publicación sin borrarla
  y sin usar el `status` que controla el negocio.
- Cuatro funciones `SECURITY DEFINER` para moderar, con la autorización en la
  primera línea. Ver [ADR 0020](decisions/0020-moderacion.md).
- `platform_admins` deja leer una sola fila: la propia.
- Se retiraron de `authenticated` los privilegios de escritura sobre
  `posts.id`, `created_by`, `created_at`, `updated_at` y `business_id`, que
  tenía por defecto.

**Aplicación**

- El grupo de rutas `(admin)`, reservado desde la Fase 0 y hasta ahora vacío.
- `/admin`: las dos colas de trabajo, dos números de contexto y las últimas
  actuaciones.
- `/admin/negocios` y `/admin/negocios/[id]`: la cola de altas, de la más
  antigua a la más reciente, y la ficha de revisión con los datos declarados,
  lo publicado y el historial.
- `/admin/publicaciones`: retirar y restituir contenido.
- `/admin/denuncias`: la cola de avisos.
- Un desplegable en el perfil público para avisar de un problema.
- El negocio ve en su panel que una publicación fue retirada, y el motivo.

**Decisiones tomadas en esta fase**

- **Un administrador no es un rol de base de datos**, así que moderar pasa por
  funciones `SECURITY DEFINER`. Conceder las columnas a `authenticated` se las
  daría a todos los usuarios. Ver [ADR 0020](decisions/0020-moderacion.md).
- **Retirar no es borrar.** La fila se queda, el negocio la ve con el motivo y
  la decisión se deshace.
- **Rechazar, suspender o retirar exige motivo**, y lo exige la base de datos,
  no solo el formulario.
- **La administración no ve borradores.** Solo lo que llegó a publicarse.
- **El panel no enseña quién denunció.** Para decidir hace falta saber qué y
  por qué, no de quién vino.
- **Denunciar exige cuenta**, y solo se puede denunciar lo que se puede ver.
- **Aprobar y verificar son dos decisiones separadas**, como lo son las dos
  columnas desde la Fase 2.
- **Sin librería de diálogos.** El formulario de aviso vive en un `<details>`
  nativo: se abre con el teclado, se cierra con Escape y no trae
  `@radix-ui/react-dialog`.

**Aplazado a propósito**

- **Moderación de productos.** Suspender el negocio retira su catálogo entero;
  la herramienta fina no existe todavía.
- **Avisar al negocio.** El motivo está en su panel, pero enterarse exige
  entrar. Necesita notificaciones.
- **Gestión de administradores desde el panel.** Conceder el rol sigue siendo
  una sentencia con la clave de servicio, y está bien que cueste.
- **El nombre de quién actuó en el registro.** `profiles` solo deja leer la
  fila propia; abrirla a toda la administración es un permiso mayor que el que
  esta fase necesita.
- **Límite de frecuencia de denuncias.** El antiduplicado impide repetir la
  misma, no abrir muchas distintas. Mismo sitio que la analítica: el borde, en
  la Fase 8.

---

## Fase 8 — Lanzamiento MVP (en curso)

_2026-09-26: la web ya vive en su dominio, `quehayhoysv.com` (paso 6 de
[`DEPLOY.md`](DEPLOY.md))._

La parte de código está hecha. Lo que queda no es código: son cuentas,
dominios y ajustes de panel, y está en [`DEPLOY.md`](DEPLOY.md).

**Hecho**

- **La escritura de analítica y denuncias deja de ser anónima.** Era el
  bloqueo declarado desde la Fase 4, y resultó estar mal diagnosticado: el
  problema no era la frecuencia sino que `anon` pudiera escribir. Ver
  [ADR 0021](decisions/0021-escritura-de-confianza.md).
- Cabeceras de seguridad, con una CSP mínima y el porqué de que no sea
  completa.
- `robots.txt` y `sitemap.xml`, este último con un cliente anónimo para que no
  pueda publicar por accidente un negocio sin aprobar.
- `docs/DEPLOY.md`: el guion de despliegue, paso a paso y con qué comprobar en
  cada uno.
- `supabase/limpiar-datos-de-prueba.sql`, que se niega a dejar la plataforma
  sin administradores.
- Un `try/catch` vacío que no tragaba nada: `insert()` devuelve el error, no lo
  lanza. Ahora un secreto mal puesto se ve en el registro del servidor.

**Pendiente, y no lo puede hacer el código**

A 2026-09-17 quedaba **una sola cosa**: el proveedor de correo real. El SMTP
integrado manda unos pocos por hora, así que quien se registre a partir de ahí
no recibe nada. Aplazado por decisión del dueño.

_Resuelto el 2026-09-25_: Resend, con el dominio `quehayhoysv.com` comprado
solo para el correo, y plantillas en español
([ADR 0026](decisions/0026-correo-con-resend.md)). De la comprobación final
solo falta ver a alguien ajeno pulsar el enlace de confirmación desde la web.

Lo demás de esta lista se cerró:

- ~~Proyecto de Supabase de producción~~ — se reutiliza el de desarrollo,
  porque el plan gratuito solo permite dos y estaban ocupados. El secreto de
  escritura se rotó.
- ~~Activar la protección contra contraseñas filtradas~~ — resultó ser de plan
  Pro, así que la hace la aplicación ([ADR 0023](decisions/0023-contrasenas-filtradas.md)).
- ~~Dominio~~ — se decidió abrir con la URL de Vercel. Sigue haciendo falta el
  día que se quiera entregar correo a terceros.
- ~~Regla de frecuencia por IP~~ — hecha el 2026-09-17. El plan gratuito solo
  admite **una** regla con límite de frecuencia, así que cubre las dos rutas
  que alimentan la audiencia en un grupo O. Ver el paso 7 de
  [`DEPLOY.md`](DEPLOY.md).
- ~~Primera cuenta de administración real, y borrar las de prueba~~ — hechas.

**Aplazado a propósito**

- **CSP completa con `nonce`.** Necesita generar un nonce por petición en el
  proxy y propagarlo a cada render. Mal hecha deja la aplicación en blanco.
- **Página de error propia por tipo de fallo.** Hoy hay una genérica.
- **Medir rendimiento real.** Sin tráfico no hay nada que medir.

---

## Fase 9 — Monetización (terminada)

Empezada el 2026-09-23 con la Fase 8 aparcada a falta del correo. Freemium
con un plan Pro a **$9.99 al mes** y **cobro manual**: el negocio paga por
transferencia o en efectivo y la administración registra el periodo. Ver
[ADR 0025](decisions/0025-planes-y-cobro-manual.md).

**Base de datos**

- `subscriptions`: un periodo pagado por fila, que se anula con motivo y no se
  borra. Un negocio es Pro mientras haya un periodo en vigor, así que el plan
  caduca solo.
- Triggers en `posts` y `products` que aplican los límites del plan Gratis
  (3 publicaciones vigentes, 1 promoción y 10 productos) con el SQLSTATE
  propio `QH402`.
- Las funciones de audiencia recortan a 7 días en Gratis y reservan la serie
  diaria y el desglose para Pro.
- `business_plan_status()` para la pantalla, y `admin_add_subscription()` y
  `admin_void_subscription()` para la administración.

**Aplicación**

- `/mi-negocio/[id]/plan`: plan, uso de cada límite, qué incluye Pro y el
  historial de pagos.
- Tarjeta de plan en el panel del negocio, y el cupo a la vista en las listas
  de publicaciones y de catálogo.
- La audiencia en Gratis enseña los totales de 7 días y qué añadiría Pro.
- En la ficha de administración del negocio: registrar un pago y anularlo.

**Decisiones tomadas en esta fase**

- **Bajar de plan no oculta nada.** Impide añadir más, no retira lo que ya
  estaba publicado.
- **Los números están escritos una sola vez**, en `private.plan_limit()`. La
  aplicación los lee de la base de datos.

**Aviso de caducidad** (2026-09-26, [ADR 0029](decisions/0029-aviso-de-caducidad.md))

- Correo al dueño siete días antes y el día que termina su Pro, desde una
  tarea diaria de Vercel. Nunca se repite y, si falla, sale al día siguiente.
- Aviso en el panel y en la página del plan, con «Renovar por WhatsApp».
- «Pro por renovar» en la portada de la administración, con el WhatsApp de
  cada negocio y el mensaje ya escrito.

**Terminada el 2026-09-26.** Queda fuera, a propósito:

- La pasarela de pago. _Descartada por ahora (2026-09-25): Pro se cotiza y se
  paga por WhatsApp, que es lo que ya hace el botón de
  `/mi-negocio/[id]/plan`._
- Recibo por pago y posición preferente para Pro, que el dueño decidió no
  incluir.

---

## Revisión general y rediseño (2026-09-25)

A petición del dueño, entre la Fase 9 y lo siguiente: revisar que todo
funcione, añadir funciones sencillas y rediseñar la web entera. Todo se
comprobó con pruebas que fallaban antes y pasan después, contra la base de
datos real y con un negocio de prueba que nunca llegó a ser público.

**Fallos encontrados y arreglados**

- **Las promociones nunca guardaron su oferta.** Descuento, código,
  condiciones y unidades se perdían desde la Fase 5: un `upsert` pedía
  permiso para actualizar `post_id`, que la migración no concede. Ver la nota
  del [ADR 0017](decisions/0017-promociones-tabla-satelite.md).
- **Una oferta mal rellenada dejaba la promoción a medias**, ocupando el
  único cupo del plan Gratis: se validaba después de crear la publicación.
  Ahora se valida antes, y si algo falla al guardarla se deshace.
- **El contenido retirado por la moderación seguía en la portada, en «Solo
  hoy» y en las categorías** para su dueño y para la administración. Faltaba
  `is_hidden` en la consulta del feed. Reproducido en SQL: 0 filas para un
  visitante, 1 para el dueño.
- **El dueño veía sus borradores en su perfil público** como si fueran
  públicos (y lo programado y lo caducado). El perfil tiene ahora su propia
  consulta, `getPublicBusinessPosts`.
- **El enlace de confirmación fallaba en otro navegador** —registrarse en
  Safari y abrir el correo en la app de Gmail— con «solicita uno nuevo», y no
  había dónde. Las plantillas pasan a `token_hash`
  ([`supabase/templates/`](../supabase/templates/README.md)) y se añade
  «Reenviar el correo».
- **El iPhone hacía zoom en cada formulario** del panel: los cuadros de texto
  y los desplegables usaban letra de 14 px.
- **La pantalla de acceso prometía «guardar negocios, productos y
  promociones»**, que no existe. Ahora dice lo que hay.

**Funciones nuevas**

- **Abierto ahora.** Aplazado desde la Fase 2. Se calcula en hora de la
  ciudad con los horarios que ya existían, contempla los que cruzan la
  medianoche, y sale en el perfil, en cada tarjeta, en un filtro del
  directorio y en un atajo de la portada.
- **Compartir** un negocio o una publicación con la hoja nativa del móvil
  (donde está WhatsApp); cada publicación tiene su ancla en el perfil.
- **Cuenta atrás** en lo que termina hoy, y **copiar el código** de una
  promoción con un toque.
- **Cartel con código QR** para el mostrador, listo para imprimir. Ver
  [ADR 0028](decisions/0028-cartel-con-codigo-qr.md).
- **«Completa tu perfil»** en el panel: ocho pasos con su porqué.
- **Reenviar el correo de confirmación.**

**Rediseño**: ver [ADR 0027](decisions/0027-rediseno-la-cartelera.md).

**Arreglado después, el 2026-09-26**, al probarlo el dueño:

- **Todos los formularios se vaciaban al dar un error.** Con
  `<form action={fn}>`, React 19 resetea los campos en cada envío, salga bien
  o mal. Quien se equivocaba en un campo perdía todo lo demás —también la
  imagen y las categorías— y veía los textos de ejemplo, que parecían sus
  datos. Ahora todos usan `useFormAction` (`components/form/`), que no
  resetea y mantiene el botón en «Guardando...».
- **Los precios se escriben en dólares**: `MoneyInput` pinta el `$` y admite
  `15`, `15,50` o `$15` (`lib/money.ts`, el mismo en navegador y servidor).
  El producto enseña en vivo cómo se verá el precio tachado y avisa, antes de
  guardar, si el «precio antes de la oferta» no es mayor que el actual.
- Comprobado con una prueba de navegador: registro, alta de negocio,
  producto y promoción con errores a propósito, sin perder nada, y los
  importes guardados exactos ($15.00 / $20.00, descuento de «2,50» → 2.50).
- Las dos plantillas `token_hash` ya están pegadas: la de registro, abierta en
  otro navegador, confirma y entra; la de recuperación la usó el dueño.

**Arreglado el 2026-09-27**: el dueño vio «Algo no ha salido bien» dos veces
al dar de alta un negocio con una cuenta nueva, y «Reintentar» no hacía nada.

- **Al confirmar la cuenta.** El primer acceso tras confirmar leía el perfil
  cuando el token tenía menos de un segundo, y PostgREST lo rechazaba con
  `PGRST303` «JWT issued at future» (su reloj va por detrás del de Auth).
  `requireProfile` lo tomaba por «usuario sin perfil». Pasó tres veces el
  26/09, siempre en el segundo siguiente a emitirse el token. Los clientes de
  Supabase usan ahora `fetchConReintento` (`lib/supabase/`), que reintenta
  solo ese error.
- **Al guardar con una foto.** Next corta las Server Actions a 1 MB y el
  panel prometía logos de 2 MB y portadas de 5 MB: un logo de 1,4 MB tumbaba
  la página. Las fotos se reducen en el navegador antes de enviarse
  (`reducirImagen`, ~1 MB en WebP) y el límite sube a 4 MB (Vercel no deja
  pasar de 4,5). Además, el aviso de «pesa demasiado» salía pero la foto se
  enviaba igual: ahora el campo se vacía.
- **Si un envío falla de todos modos**, `useFormAction` lo convierte en un
  aviso dentro del formulario y no se pierde nada de lo escrito.
- **«Reintentar»** usaba `reset()`, que no vuelve a pedir la página al
  servidor. Ahora usa `retry()` (Next 16).
- Comprobado con pruebas de navegador contra el código anterior (fallaban) y
  el nuevo: logo, portada de 6 MB, avatar, producto y publicación con fotos
  de móvil, el botón «Reintentar» y un envío de más de 4 MB forzado.

**Pendiente de esta revisión**

- La promoción que ya existía se quedó sin su oferta: hay que abrirla en el
  panel y volver a guardarla con el descuento.
- La administración no se probó con sesión: las pruebas no pueden darse ese
  permiso. Solo cambió de marco; lo comprueba el dueño con su cuenta.

---

## «Solo hoy», de verdad (2026-09-28)

A petición del dueño, que lo llama el alma del proyecto. Ver
[ADR 0030](decisions/0030-solo-hoy-es-lo-que-ocurre-hoy.md), que sustituye
al [0018](decisions/0018-solo-hoy.md).

**Base de datos**

- `posts` sabe cuándo **pasa** algo, además de cuándo se ve: `schedule`
  (`range`, `day`, `weekly`), `occurs_on`, `weekdays`, `time_start` y
  `duration_minutes`, con un CHECK que exige a cada forma sus datos.
- Para lo de un día, `ends_at` lo calcula un trigger que se dispara antes que
  el de los límites del plan.
- Lo publicado antes queda como «varios días» y se sigue viendo igual.

**Aplicación**

- Al publicar, **«¿Cuándo es?»**: un solo día, cada semana o varios días
  seguidos, con «todo el día» o «a una hora» y cuánto dura. Un evento propone
  hora solo.
- **Las promociones de cada semana salen solas** en «Solo hoy» los días que
  tocan, sin volver a publicarlas: son una sola publicación.
- **«Solo hoy» es la agenda del día**: Empieza pronto, Ahora mismo, Más
  tarde, y debajo Mañana. Lo de varios días ya no sale ahí, ni su último día.
- **El aviso en vivo**: «Hoy a las 6:00 p. m.» pasa solo, sin recargar, a
  «Empieza en 1 hora» (brasa, la chispa latiendo, la tarjeta encendida), a
  «Ahora mismo» (verde) y a «Ya terminó».
- **«Añadir a mi calendario»**: un `.ics` con aviso una hora antes, y lo
  semanal como serie. La alerta que llega sin tener la web abierta.
- `/promociones`: todas las promociones vigentes, que antes estaban debajo
  de «Solo hoy».
- La portada: la franja «Termina hoy» pasa a «Solo hoy», con el mismo orden y
  los mismos avisos.
- El perfil del negocio pone primero lo que ocurre hoy; el panel dice de cada
  publicación cuándo es y si sale en «Solo hoy».

**Comprobado**

- La migración, antes de aplicarla, en una transacción deshecha: el fin
  calculado (también cruzando la medianoche), doce combinaciones inválidas
  rechazadas, el orden de los triggers y los permisos del dueño.
- La agenda (30 casos, con el ejemplo del dueño: a las 5 un evento de las 6
  dice «Empieza en 1 hora») y el `.ics`, leído con una librería de calendario
  independiente (9 casos: zona horaria, series, «hasta», tildes).
- En el navegador, con una cuenta y un negocio de prueba: publicar cada forma
  por el formulario, los errores sin perder lo escrito, las pantallas, el
  aviso cambiando solo de «Hoy a las 4:25» a «Empieza en 1 hora» con la
  tarjeta encendida, y editar. Todo borrado después.

**Pendiente, a propósito**

- Saltarse un día concreto de una semanal (un festivo).
- Un punto en la pestaña «Hoy» cuando algo empieza pronto.

---

## Prelanzamiento (desde 2026-10-03)

A petición de los dueños, una revisión de negocio antes de anunciar la web.
El plan completo, por secciones y con casillas, está en un documento
compartido; aquí se apunta lo que ya está en el código. Objetivo: lanzamiento
suave del 1 al 15 de noviembre y apertura pública a mediados de mes, antes del
Carnaval de San Miguel.

**Sección 1, imprescindible antes de abrir**

- **Los programas no cuentan como personas.** 261 de los 302 «visitantes»
  registrados eran buscadores y vistas previas de enlaces. Ver
  [ADR 0032](decisions/0032-los-automatas-no-cuentan.md).
- **Copia de seguridad semanal** de la base y las imágenes, en GitHub
  Actions. Ver [`BACKUP.md`](BACKUP.md). Falta poner los secretos y probar
  una restauración.

- **Textos legales, en borrador**: `/privacidad` y `/terminos` (con las
  condiciones para negocios en `#negocios`), enlazados desde el pie, el
  registro y el alta de negocio. Describen lo que hace el código. El titular
  y el correo van en `siteConfig.legal`; un dato por decidir se marca con
  `Pendiente`, resaltado. El aviso de «Borrador» se quita cuando los revise
  un abogado.

**Sección 3, experiencia del negocio**

- **Ubicación desde el móvil**: «Usar mi ubicación actual», pegar los
  números o la dirección de Google Maps, y comprobarla antes de guardar.
- **WhatsApp con el mensaje ya escrito**, en el perfil y en cada
  publicación (`mensajeAlNegocio`): el negocio ve de dónde viene cada
  cliente.
- **`/para-negocios`**: qué gana un negocio, Gratis frente a Pro con los
  límites leídos de la base
  ([ADR 0033](decisions/0033-limites-del-plan-en-publico.md)), cómo empezar
  y preguntas frecuentes.

- **Plantillas de publicación** (`features/posts/plantillas.ts`): menú del
  día, 2x1, happy hour, descuento de hoy, música en vivo y recién llegado.
  Rellenan el formulario, también «¿Cuándo es?», y tienen atajos en la
  lista de publicaciones (`?plantilla=`).

- **Continuar con Google** en `/login` y `/registro`. El botón solo sale
  cuando Supabase tiene Google activo; activarlo es de panel, en
  [`DEPLOY.md`](DEPLOY.md) (paso 2). El perfil toma el nombre de Google
  (`20261003194904_nombre_desde_google`).
- **Botón oficial de Google y One Tap** (2026-10-04, ADR 0034): la pantalla
  de Google nombra a quehayhoysv.com en vez de supabase.co. Se activa con
  `NEXT_PUBLIC_GOOGLE_CLIENT_ID` y los orígenes de JavaScript en Google
  Cloud ([`DEPLOY.md`](DEPLOY.md), pasos 4, 8 y 9).

Sección 3 cerrada (2026-10-05): botón oficial y One Tap en producción, app
de Google publicada («In production») y probada con una cuenta ajena, marca
verificada con logo. Search Console verificado (propiedad de dominio, TXT en
el DNS de Vercel: no borrarlo) y sitemap enviado.

**Lo que esos textos prometen, y el código o la operación tienen que
cumplir:**

- **Las visitas y búsquedas se borran a los 24 meses.** Es el «recorte por
  antigüedad» aplazado en la Fase 6, que deja de ser opcional. El índice por
  fecha ya existe; falta la tarea que borre. Fecha límite: 24 meses después
  del primer evento que sobreviva a la limpieza previa al lanzamiento.
- **Borrar una cuenta en 30 días a petición.** Sin botón: desde el panel de
  Supabase (Authentication → Users). Borrar el usuario borra en cascada su
  perfil, sus pertenencias a negocios y sus denuncias, y deja anónimos sus
  eventos. **Su negocio no se borra**: se queda publicado y sin nadie que lo
  gestione. Antes, preguntar si se retira o se pasa a otra persona, como dice
  la política.
- **Devolver Pro en los primeros 8 días**, solo la primera vez. Se anula el
  periodo con `admin_void_subscription` y el motivo, y se devuelve el dinero
  por el mismo medio, en 10 días hábiles como mucho.
- **El precio de Pro es con IVA incluido.**

**Pendiente de esta sección:** revisión legal de los textos; pasar Vercel a
Pro antes de cobrar (Hobby no admite uso comercial); separar desarrollo de
producción. Los datos ficticios se borraron el 2026-10-07; Culture Barber
Studio, dado de alta ese día, es el primer negocio real.

**Sección 4, experiencia del visitante** (2026-10-04):

- **«Soy un negocio» en vez de «Crear cuenta»** en la cabecera, hacia
  `/para-negocios`: para ver lo que hay no hace falta cuenta. Los textos de
  `/login` y `/registro` hablan ya al negocio.
- **El destino sobrevive al registro.** «Registrar mi negocio» sin sesión
  llevaba a entrar, de ahí a crear la cuenta, y acababa en el perfil. Ahora
  `next` viaja por `/login` → `/registro` → correo de confirmación →
  `/onboarding` → destino. El layout del panel sabe qué ruta se pidió por la
  cabecera `x-qhh-ruta`, que pone el proxy (`RUTA_PEDIDA` en `lib/forms.ts`).
- **Una página por publicación** (`/negocios/[slug]/[id]`), que es lo que se
  comparte: la vista previa de WhatsApp lleva su título, cuándo es y su foto.
  Si ya terminó, dice que se acabó y manda al negocio, no un 404. El perfil
  del negocio también tiene ya su propia vista previa: antes todas decían
  «¿Qué hay hoy? — San Miguel».
- **Búsqueda sin resultados → «Recomiéndanos un lugar»**, por WhatsApp a la
  plataforma con la búsqueda escrita, y «Es mi negocio».
- **Instalable** (`app/manifest.ts`, iconos de `scripts/marca.mjs`, y
  `appleWebApp` para el iPhone), con atajos a Solo hoy, Promociones y Buscar.
- **Ficha para Google** (JSON-LD `LocalBusiness`) en cada negocio aprobado:
  dirección, ubicación, teléfono, horario y redes
  (`features/businesses/ficha-para-buscadores.ts`). Se puede validar en
  [search.google.com/test/rich-results](https://search.google.com/test/rich-results).

**Sección 5, operación** (2026-10-07):

- **Pantallas de carga** al pasar de una página a otra, con la forma de cada
  página, y la pestaña de la barra de abajo responde al toque
  ([ADR 0035](decisions/0035-pantallas-de-carga.md)). Un negocio que no
  existe pasa a responder 200 con `noindex` en vez de 404.
- **Aviso de errores** ([ADR 0036](decisions/0036-aviso-de-errores.md)):
  los del servidor y los del navegador se apuntan en `app_errors`, llega un
  correo por cada error nuevo (como mucho uno por hora del mismo, diez en
  total) y se ven todos en `/admin/errores`.
- **Texto alternativo** en las fotos de publicaciones y productos: su título
  o su nombre. Logos y portadas siguen decorativos (el nombre va al lado).

**Navegación sin duplicados** (2026-10-15,
[ADR 0038](decisions/0038-sin-entrar-ni-promociones.md)):

- **Sin «Entrar» para el visitante.** «Soy un negocio» es la única puerta
  del negocio en la cabecera; en la barra de abajo, sin sesión, «Entrar»
  pasa a ser «Categorías». Quien ya tiene cuenta entra desde
  `/para-negocios` («Entra a tu panel») o desde «Mis negocios» en el pie.
- **Sin pestaña «Promociones».** Hacía lo mismo que «Solo hoy» a ojos del
  visitante. `/promociones` redirige a `/hoy`; las de temporada siguen en la
  portada, en su negocio y en su categoría.

**La mecha del día** (2026-10-15,
[ADR 0039](decisions/0039-la-mecha-del-dia.md)): la perforación de la hoja
de la portada es una mecha que la chispa del logo quema de medianoche a
medianoche, con «Quedan … de hoy» y los planes del día como nudos. El
almanaque cuelga de un clavo y se balancea al arrancar la hoja de ayer, y la
esquina doblada deja ver el número de mañana.

**El dorso de la hoja: revisión general** (2026-11-13,
[ADR 0040](decisions/0040-el-dorso-de-la-hoja.md), publicada el mismo
día):

- **Arreglos**: el año que se salía de la hoja pequeña de «Solo hoy», el
  titular de categoría que desbordaba la página en móviles de 320–360 px, la
  pestaña del perfil que se quedaba marcada, las tarjetas apretadas en una
  tableta y las dependencias con avisos (`npm audit fix`).
- **Portada**: «También en la ciudad» se desliza en el móvil (la portada es
  un 25 % más corta), «Explora» solo enseña categorías con negocios —la
  tarea «esconder categorías vacías»— y termina con **el dorso de la hoja**:
  el refrán del día, la luna y las fechas señaladas que vienen
  (`lib/almanaque.ts`).
- **Compartir**: el cartel de una publicación sin foto para la vista previa
  de WhatsApp (`negocios/[slug]/[id]/cartel`), «Compartir la agenda» en
  «Solo hoy», «También hoy» debajo de cada publicación y la ficha de un
  evento para los buscadores.
- **`/para-negocios`**: «Así sale lo tuyo» con el nombre que escriba el
  dueño y la barra de «¿Cuándo se paga solo Pro?».

Por comprobar al publicar: el cartel en un WhatsApp de verdad y la ficha de
un evento en la prueba de resultados enriquecidos de Google.

---

## Notas sobre fases posteriores

Antes de enseñar un solo número a un negocio tiene que resolver dos cosas:
deduplicar y limitar la frecuencia — cualquiera puede enviar eventos
repetidos — y agregar, porque la privacidad exige que nunca se exponga la
fila individual.

- La **Fase 9** no puede facturar por las métricas de audiencia hasta que la
  Fase 8 esté cerrada entera, incluida la regla de frecuencia del paso 7 de
  [`DEPLOY.md`](DEPLOY.md).
- La **Fase 12** asume que la ciudad nunca se escribió a fuego en la lógica de
  negocio: hoy vive en `src/config/site.ts` y mañana en una tabla `cities`.
