# Modelo de seguridad

> **Regla fundamental: nunca confiar en el frontend para autorización.**
> Ocultar un botón no es seguridad. Si un dato no debe verse, la base de datos
> debe negarse a devolverlo.

Estado: la Fase 1 ha implementado la primera parte de este modelo — `profiles`,
`platform_admins` y el bucket `avatars`. El resto describe cómo deben
construirse las tablas de las fases siguientes.

---

## 1. Dónde vive la autorización

La frontera de seguridad es **PostgreSQL con Row Level Security**, no la
aplicación. Toda tabla que se cree debe:

1. Crearse con `ENABLE ROW LEVEL SECURITY`.
2. Tener políticas explícitas de `SELECT`, `INSERT`, `UPDATE` y `DELETE`.
3. No tener ninguna ruta de acceso que dependa de que el cliente se porte
   bien.

Sin política, no hay acceso: ese es el estado por defecto correcto.

Las comprobaciones en layouts y componentes (redirigir a `/login`, esconder
acciones) existen para dar **buena experiencia de usuario**, no para proteger
datos. Son defensa en profundidad.

---

## 2. Las claves

| Clave                             | Visibilidad | Salta RLS | Uso                  |
| --------------------------------- | ----------- | --------- | -------------------- |
| Publicable (`sb_publishable_...`) | Pública     | No        | Navegador y servidor |
| Secreta / `service_role`          | **Secreta** | **Sí**    | Nada, por ahora      |

La clave publicable viaja al navegador y eso es correcto: por sí sola no
concede ningún permiso más allá de lo que las políticas RLS permitan al rol
anónimo o al usuario autenticado.

La clave secreta **ignora por completo RLS**. Hoy no se usa en el proyecto.
Cuando alguna tarea de administración la necesite:

- Debe vivir solo en variables de entorno del servidor (nunca `NEXT_PUBLIC_*`).
- Debe importarse únicamente desde módulos marcados con `import "server-only"`.
- Debe usarse en el menor número posible de operaciones, cada una revisada.

---

## 3. Reglas de autorización del producto

Estas son las reglas que las políticas deberán implementar.

**Usuarios**

- Un usuario solo puede leer y modificar su propio perfil, sus preferencias y
  sus interacciones (guardados, seguimientos).
- Los datos públicos de un perfil (nombre visible, avatar) pueden ser visibles;
  el resto no.

**Negocios**

- Un negocio solo puede ser modificado por los usuarios que sean miembros de
  ese negocio, a través de la tabla `business_members`.
- **No** existe un `business_id` dentro del usuario: la relación es
  muchos-a-muchos y con rol (`owner`, `manager`, `editor`). Ver
  [`decisions/0003-usuarios-y-negocios.md`](decisions/0003-usuarios-y-negocios.md).
- Un negocio solo puede crear productos, publicaciones y promociones que le
  pertenezcan a él mismo.

**Público**

- Los visitantes sin sesión solo pueden leer contenido público y aprobado:
  negocios en estado `approved`, y sus productos y publicaciones activas.
- Un negocio en estado `pending`, `rejected` o `suspended` no es visible para
  el público, pero sí para sus propios miembros y para los administradores.

**Administradores**

- El rol de administrador se comprueba en la base de datos, no por un valor
  que el cliente pueda enviar.
- Las acciones de moderación quedan registradas para poder auditarlas.

---

## 4. Storage

Los buckets previstos (`avatars`, `business-logos`, `business-covers`,
`product-images`, `post-images`) son de lectura pública, pero la escritura se
restringe con políticas:

- Un usuario solo puede escribir en su propia carpeta de `avatars`.
- Un miembro de un negocio solo puede escribir en las carpetas de ese negocio:
  la ruta del archivo incluye el `business_id` y la política lo verifica.
- Límites de tamaño y de tipo MIME por bucket.

No subir a Storage nada que deba ser privado sin antes cambiar el bucket a
privado y servirlo con URLs firmadas.

---

## 5. Datos personales y privacidad

El producto ofrecerá a los negocios datos de audiencia (rangos de edad,
intereses, zonas, horarios). Esos datos se exponen siempre **agregados**:

- Nunca se muestra a un negocio qué usuario concreto vio o guardó su contenido.
- Los umbrales mínimos de agregación se definirán en la Fase 6 (Analytics)
  para evitar la reidentificación cuando hay pocos usuarios.

La tabla de eventos guardará el identificador de usuario para poder construir
recomendaciones, pero ese acceso queda restringido por RLS al propio usuario y
a procesos del servidor: un negocio nunca lee filas individuales.

---

## 6. Checklist para cada fase nueva

Antes de dar una fase por terminada:

- [ ] Toda tabla nueva tiene RLS activado y políticas explícitas.
- [ ] Se ha probado el acceso como usuario anónimo, como usuario ajeno y como
      propietario legítimo.
- [ ] Ninguna Server Action confía en un identificador enviado por el cliente
      sin verificar la pertenencia.
- [ ] Ningún secreto ha entrado en una variable `NEXT_PUBLIC_*`.
- [ ] Los advisors de seguridad de Supabase no reportan problemas nuevos.

---

## 7. Qué está implementado hoy (Fase 1)

**Tablas**

| Tabla             | RLS | Políticas                                                              |
| ----------------- | --- | ---------------------------------------------------------------------- |
| `profiles`        | Sí  | SELECT, INSERT y UPDATE, siempre sobre la propia fila                  |
| `platform_admins` | Sí  | Ninguna, y privilegios revocados: nadie accede con la clave publicable |

No hay política de DELETE en `profiles`: el perfil se borra en cascada al
eliminar la cuenta en `auth.users`.

**Storage**

El bucket `avatars` es de lectura pública y de escritura restringida: la ruta
del archivo empieza por el id del usuario y la política comprueba esa primera
carpeta. Límite de 2 MB y solo JPG, PNG o WebP, tanto en el bucket como en la
validación de la Server Action.

**Comprobado con pruebas reales contra la API**

- Un visitante sin sesión no obtiene ninguna fila de `profiles`.
- Un usuario autenticado solo ve su propio perfil.
- Un usuario no puede modificar el perfil de otro: la actualización afecta a
  cero filas, sin error engañoso.
- `platform_admins` responde "permission denied" a un usuario autenticado.
- `is_platform_admin` ya no existe como endpoint RPC (404).
- `?next=https://otro-sitio` en el login se descarta: no hay redirector
  abierto.

**Avisos de los advisors aceptados a propósito**

- `platform_admins` tiene RLS sin políticas. Es justo lo que se busca:
  denegar todo acceso desde el cliente.
- La clave foránea `platform_admins.granted_by` no tiene índice. La tabla
  tendrá unas pocas filas; un índice ahí no aporta nada.

**Pendiente antes de producción**

- Proveedor de correo real. El SMTP integrado de Supabase está limitado a unos
  pocos envíos por hora y no sirve para usuarios reales.
  _Resuelto el 2026-09-25 con Resend y un dominio propio, DKIM y DMARC
  incluidos ([ADR 0026](decisions/0026-correo-con-resend.md))._
- Borrar las cuentas de prueba creadas por `supabase/seed-dev.sql`.
  _Hecho el 2026-09-17, paso 5 de `docs/DEPLOY.md`._
- Revisar la política de contraseñas y rechazar las que ya estén filtradas.
  _Resuelto en la Fase 8, §15._

---

## 8. Qué añadió la Fase 2

**Tablas**

| Tabla              | RLS | Lectura                                          | Escritura                            |
| ------------------ | --- | ------------------------------------------------ | ------------------------------------ |
| `categories`       | Sí  | Públicas si están activas                        | Solo administradores                 |
| `businesses`       | Sí  | Aprobados, o cualquier estado si eres del equipo | Propietarios y gerentes, por columna |
| `business_members` | Sí  | Los miembros del propio negocio                  | Solo propietarios                    |
| `business_hours`   | Sí  | La que tenga el negocio                          | Cualquier miembro                    |

**Privilegios por columna**

RLS decide qué filas, no qué columnas. `status`, `is_verified`, `status_note`,
`slug` y `created_by` están fuera de los `GRANT` de `authenticated`, así que un
negocio no puede aprobarse ni verificarse a sí mismo aunque la política de
actualización le deje editar su fila. Ver
[ADR 0012](decisions/0012-privilegios-por-columna.md).

Tampoco hay `DELETE`: un negocio se suspende, no se borra.

**Storage**

`business-logos` (2 MB) y `business-covers` (5 MB), de lectura pública. La ruta
empieza por el id del negocio y la política comprueba esa carpeta contra
`business_members`.

**Comprobado con pruebas reales contra la API**

- Un anónimo no ve los negocios `pending`, ni por el directorio ni por su URL.
- Un usuario no ve ni puede abrir el panel del negocio de otro: responde 404,
  sin distinguir entre "no existe" y "no es tuyo".
- Autoaprobarse, autoverificarse, cambiar el slug y borrar el negocio devuelven
  los cuatro `42501 permission denied`.
- Editar un campo legítimo del propio negocio funciona.
- El propietario sí ve la vista previa de su negocio en revisión.

**Moderación mientras no exista el panel de administración**

Aprobar un negocio es, hoy, una sentencia en el SQL editor de Supabase:

```sql
update public.businesses
set status = 'approved', is_verified = false
where slug = 'el-slug-del-negocio';
```

Es deliberado que no haya forma de hacerlo desde la aplicación: el panel de
administración llega en la Fase 7, y hasta entonces aprobar exige acceso con
la clave secreta.

**Sigue pendiente antes de producción**

- Proveedor de correo real.
- Rechazar las contraseñas que ya estén filtradas. _Resuelto en la Fase 8, §15._
- Borrar los datos de prueba de `supabase/seed-dev.sql`.
  _Hecho el 2026-09-17, paso 5 de `docs/DEPLOY.md`._

---

## 9. Qué añadió la Fase 3

**Tablas**

| Tabla      | RLS | Lectura                                          | Escritura         |
| ---------- | --- | ------------------------------------------------ | ----------------- |
| `products` | Sí  | La que tenga el negocio                          | Cualquier miembro |
| `posts`    | Sí  | Publicadas y vigentes; el equipo ve todo lo suyo | Cualquier miembro |

Los productos y las publicaciones son **contenido**: los gestiona cualquier
miembro del equipo, incluido el rol `editor`. Editar los datos del negocio
sigue siendo cosa de propietarios y gerentes.

**La visibilidad se delega, no se duplica**

Las políticas de `products` y `posts` preguntan si el negocio es visible con
una subconsulta a `businesses`, que pasa por las políticas de esa tabla. Así
hay una sola definición de "negocio visible" y no dos que puedan divergir
cuando cambien los estados.

**Temporalidad**

Una publicación es pública cuando está `published`, ya ha empezado y no ha
caducado. El equipo ve además sus borradores, lo programado y lo caducado. La
condición vive en la política, no en la consulta de la aplicación: quien
consulte la API directamente obtiene lo mismo.

**Restricciones que impiden datos incoherentes**

- `products_previous_price_mayor`: un precio tachado que no sea mayor que el
  actual no es un descuento.
- `posts_vigencia`: la fecha de fin debe ser posterior a la de inicio.
- `posts_producto_coherente`: una publicación de tipo producto debe decir qué
  producto destaca.

**Comprobado con pruebas reales contra la API**

- Un anónimo ve las 3 publicaciones vigentes de las 6 que existen: no ve la
  programada, ni la caducada, ni el borrador.
- El dueño ve las 6; un usuario ajeno ve las mismas 3 que el público.
- Los productos de un negocio en revisión no los ve nadie de fuera del equipo.
- Un usuario no puede publicar ni borrar en el negocio de otro.
- Las tres restricciones anteriores rechazan los datos incoherentes.
- Una hora escrita como las 10:00 se guarda como las 16:00 UTC y se vuelve a
  leer como las 10:00 en San Miguel.

---

## 10. Qué añadió la Fase 4

**El buscador no es una puerta trasera**

`search_businesses()` y `search_products()` son **SECURITY INVOKER**, el valor
por defecto: se ejecutan con los permisos de quien llama, así que las políticas
RLS de las tablas que leen siguen aplicándose. Una función de búsqueda
`SECURITY DEFINER` habría sido exactamente eso, una vía para leer lo que RLS
oculta. Lo mismo vale para `businesses_near()`.

Además filtran por `approved`, que **no es seguridad sino criterio**: RLS ya
oculta lo que no es público, pero un miembro tiene visibilidad sobre su propio
negocio pendiente y no debe encontrárselo mezclado en un buscador público.

**La entrada del buscador se limpia en la base de datos**

`to_tsquery()` falla con un error de sintaxis en cuanto alguien escribe `&` o
un paréntesis, y es entrada pública. La conversión de texto libre a `tsquery`
vive en `private.to_search_query()`, no en la aplicación: así no se puede
saltar llamando a la API directamente. La consulta se acota a 8 palabras y el
límite de resultados a 50, ambos dentro de la función.

**`private` sigue sin exponerse**

Dar `usage` del esquema `private` a `anon` era necesario para que las funciones
públicas de búsqueda llamen a sus ayudantes. No cambia nada de fuera: PostgREST
no expone ese esquema, y está comprobado que `/rpc/to_search_query`,
`/rpc/immutable_unaccent`, `/rpc/is_business_member` y `/rpc/is_platform_admin`
responden 404.

**`analytics_events`: nadie lee, y es a propósito**

La tabla tiene RLS activado y **ninguna política de SELECT**. Ni el público, ni
un negocio sobre sus propios eventos, ni un usuario sobre los suyos. Además se
retira el privilegio `select`: son dos capas distintas, y la segunda sigue en
pie si alguien añadiera una política por error.

Un negocio verá audiencia **agregada** cuando la Fase 6 escriba las consultas
que la agregan. Nunca la fila individual, nunca quién.

Lo que el cliente **no** puede escribir:

- `user_id`: lo impone un trigger con `auth.uid()`. No está en el GRANT.
- `occurred_at`: fuera del GRANT, así que no se puede fechar un evento en el
  pasado.
- Un evento contra un negocio que no puede ver: el `with check` lo comprueba
  con una subconsulta que pasa por las políticas de `businesses`. Eso cierra
  también el uso de la clave ajena como oráculo para averiguar qué negocios
  existen.

**Límite conocido, y lo que hay que hacer con él**

Cualquiera puede enviar eventos repetidos. Es inherente a la analítica escrita
desde el cliente y no se resuelve con permisos. **Antes de que la Fase 6
enseñe estos números a un negocio o los use para facturar**, hace falta
limitación de frecuencia y deduplicación. Queda anotado aquí y en el roadmap.

**`product_categories`**

La lectura se delega en `products`, que a su vez la delega en `businesses`:
tres tablas y una sola definición de "esto es público". Escribir exige ser
miembro del negocio dueño del producto. No hay política de UPDATE, porque una
fila de esa tabla no tiene nada que actualizar.

El tope de 3 categorías por producto lo impone un trigger, no el formulario.
No es un problema de permisos — el negocio es dueño de su producto — sino de
calidad del descubrimiento: marcar las 18 categorías sería la forma más barata
de aparecer en todas partes.

**La ubicación del visitante**

Se pide al pulsar, nunca al cargar la página, y se redondea a tres decimales
(unos 110 metros) antes de ponerla en la URL, donde acaba en el historial del
navegador y en los registros del servidor. Ver
[ADR 0016](decisions/0016-ubicacion-del-visitante.md).

**Comprobado con pruebas reales contra la API**

- Ni un anónimo ni un usuario con sesión pueden leer un solo evento (42501).
- No se puede atribuir un evento a otra persona, fecharlo en el pasado, ponerle
  texto de búsqueda si no es una búsqueda, ni dirigirlo a un negocio oculto.
- El propio dueño de un negocio pendiente no lo saca por el buscador, ni por el
  directorio, ni por su categoría; sí lo ve en su panel y en su vista previa.
- Un anónimo no clasifica productos; un usuario no clasifica ni desclasifica
  productos ajenos; nadie actualiza filas de `product_categories`.
- La base de datos rechaza la cuarta categoría de un producto.
- Una búsqueda con `& ( ! | :*` se limpia y devuelve resultados normales en vez
  de un error de sintaxis.
- Las cuatro funciones del esquema `private` responden 404 por la API.

---

## 11. Qué añadió la Fase 5

**La integridad de una promoción no depende de la aplicación**

`promotions` solo puede tener filas de publicaciones de tipo `promotion`, y lo
garantiza una clave ajena compuesta `(post_id, post_type) → posts(id, type)`
con `post_type` fijada por un CHECK. Ni un trigger ni una comprobación en la
Server Action: el esquema. Ver
[ADR 0017](decisions/0017-promociones-tabla-satelite.md).

Eso cierra de paso un agujero que un trigger ingenuo habría dejado abierto: no
se puede cambiar el tipo de una publicación mientras tenga condiciones
colgando. Comprobado que el intento falla con `23503`.

**`post_type` no se escribe desde el cliente**

Es maquinaria de integridad, no un dato del negocio, así que se le retira el
privilegio sobre esa columna igual que a los campos de moderación
([ADR 0012](decisions/0012-privilegios-por-columna.md)). El `default` la
rellena.

**Un CHECK que evalúa a NULL pasa**

Las restricciones por tipo de descuento llevan un `is not null` explícito en
cada rama. Sin él, una promoción «del 20 %» con el porcentaje vacío se
publicaría igual y la tarjeta diría `-null%`. Se detectó comparando las dos
versiones antes de aplicar la migración, no después.

**La visibilidad se delega, tres tablas de profundidad**

`promotions` → `posts` → `businesses`. Una promoción se ve exactamente cuando
se ve su publicación: si está en borrador, programada o caducada, sus
condiciones y su código tampoco se ven. Una sola definición de qué es público.

**Comprobado con pruebas reales contra la API**

- No se puede colgar una promoción de una novedad (`23503`).
- No se puede cambiar el tipo de una promoción que tiene condiciones (`23503`).
- No se puede escribir `post_type` (`42501`).
- Las nueve variantes incoherentes de descuento se rechazan: porcentaje sin
  cifra, porcentaje de 150 y de 0, cantidad sin cifra, precio sin precio,
  precio y porcentaje a la vez, regalo con cifra, unidades negativas y código
  de una sola letra. Un cambio válido sí pasa.
- Un anónimo no crea promociones; otro usuario no edita ni borra las ajenas, y
  el valor queda intacto tras el intento.
- Las condiciones de un borrador no las ve el público; su dueña sí.
- Borrar la publicación arrastra sus condiciones.

---

## 12. Qué añadió la Fase 6

**La excepción a la regla de SECURITY INVOKER, y por qué es segura**

`analytics_events` sigue sin política de SELECT, así que por la API no se lee
ni una fila. Un negocio ve sus números a través de tres funciones
`SECURITY DEFINER` — `business_audience_totals`, `business_audience_daily` y
`business_contact_methods` — que son la única vía de lectura de esa tabla.

Lo que las hace seguras no es RLS sino tres propiedades. **Si alguien las toca,
las tres tienen que seguir siendo ciertas:**

1. Comprueban la autorización en la primera línea y abortan con un 42501.
2. Devuelven exclusivamente agregados. Ninguna devuelve una fila, ni un
   `user_id`, ni un `session_id`.
3. No construyen SQL dinámico. De fuera solo entran un uuid y un número de
   días, acotado entre 1 y 365.

Ver [ADR 0019](decisions/0019-audiencia-agregada.md).

**Se cuentan personas, no visitas**

`count(distinct session_id)`, nunca `count(*)`. El panel no enseña un contador
de visitas en ninguna parte: sería vanidad y además inflable con F5.

El identificador de visitante es un uuid aleatorio en una cookie propia,
**httpOnly** (ningún script de la página puede leerla), `SameSite=lax`, de 90
días **sin renovar** — caduca 90 días después de la primera visita, no de la
última. No lleva correo, ni nombre, ni IP, y no se cruza con nada.

Al salir de El Salvador (Fase 12) habrá que revisar el consentimiento: en la UE
una cookie de analítica sí lo requiere.

**El propio equipo no cuenta**

Las tres funciones excluyen los eventos cuyo `user_id` pertenece a
`business_members` del negocio. Sin eso, el primer número que vería un dueño
sería el de sus propias recargas.

**Deduplicación en el esquema**

Índice único sobre `(session_id, type, occurred_hour, business_id,
category_id, contact_method, query)` con `nulls not distinct`. La misma
persona, el mismo evento y la misma hora escriben una fila. Comprobado: seis
visitas al mismo perfil desde dos navegadores dejan dos filas, no seis.

**Sin identificador no hay evento**

`session_id` es `not null`. Una fila sin él no contaría para nada — las
métricas cuentan personas distintas — y solo engordaría la tabla.

**El endpoint de clics de contacto**

`POST /api/eventos/contacto` es público, como el resto de la escritura de
analítica. Valida con Zod, la política RLS exige que el negocio sea visible
para quien envía, y el índice único impide repetir dentro de la hora.

**Límite conocido, y cuándo deja de ser aceptable**

Quien llame a la API directamente puede rotar el uuid e inflar los números. No
lo arregla ningún permiso: es analítica escrita desde el cliente. La defensa es
limitar la frecuencia en el borde, y pertenece a la Fase 8. **Antes de facturar
por estos números hay que hacerlo.**

**Comprobado con pruebas reales contra la API**

- Ni el propio dueño puede leer `analytics_events` en crudo (42501).
- Las tres funciones: 401 para un anónimo, 403 para un usuario ajeno, 200 para
  el equipo del negocio.
- `/mi-negocio/[id]/audiencia` responde 404 a un usuario ajeno y redirige al
  login sin sesión.
- Seis visitas al mismo perfil desde dos navegadores distintos: dos personas.
- Dos clics de contacto iguales de la misma persona: una fila.
- El endpoint rechaza un uuid mal formado y un método de contacto inventado.
- La dueña mirando su propio perfil no aparece en su audiencia.

---

## 13. Qué añadió la Fase 7

**Un administrador no es un rol de base de datos**

Es un usuario `authenticated` con una fila en `platform_admins`. Los
privilegios de columna se conceden por rol, así que dar
`update (status)` a `authenticated` para que puedan los administradores es
dárselo a todos los usuarios de la plataforma. Eso deshace el
[ADR 0012](decisions/0012-privilegios-por-columna.md).

Por eso moderar pasa por cuatro funciones `SECURITY DEFINER`:
`admin_review_business`, `admin_set_business_verified`,
`admin_set_post_hidden` y `admin_resolve_report`. Es la segunda excepción a la
regla de dejar `SECURITY INVOKER` lo que expone la API, con las mismas
garantías del [ADR 0019](decisions/0019-audiencia-agregada.md) más una:

1. La autorización es la primera línea del cuerpo:
   `private.require_platform_admin()` aborta con un 42501.
2. Cada función hace una cosa acotada. No reciben nombres de tabla ni de
   columna.
3. Nada de SQL dinámico.
4. **Toda actuación deja rastro** en `moderation_actions`, en la misma
   transacción que el cambio.

Ver [ADR 0020](decisions/0020-moderacion.md).

**La retirada de una publicación no usa el estado del negocio**

`posts.status` lo controla el negocio. Si moderar escribiera ahí, el negocio
desharía la decisión en dos clics. La retirada es `posts.is_hidden`, una
columna que el equipo **ve pero no escribe**, con `hidden_note` al lado para
que sepa por qué.

**Se cerró un agujero viejo en `posts`**

La tabla tenía el privilegio de escritura por defecto sobre **todas** sus
columnas. Al retirárselo para dejar fuera `is_hidden`, se quitaron también
`id`, `created_at`, `updated_at` y `created_by` del INSERT, y `business_id`
del UPDATE. Hasta esta migración, quien creaba una publicación podía
atribuírsela a otra persona pasando `created_by`.

**Denuncias**

- Denunciar exige sesión. Sin identidad detrás no se le puede pedir a nadie que
  explique su aviso.
- Solo se puede denunciar lo que se puede ver: la política de inserción
  comprueba el objetivo con subconsultas que pasan por las políticas de
  `businesses` y `posts`.
- `reported_by` no está en el GRANT de inserción: lo pone el servidor, por
  defecto y por trigger.
- Ni quien denuncia ni el negocio denunciado leen la tabla. Solo la
  administración.
- El panel no enseña quién denunció.
- Antiduplicado por índice único con `nulls not distinct`, por lo mismo que en
  la Fase 6.

**La administración no ve borradores**

La rama que se añadió a la política de `posts` exige `status = 'published'`.
Ve lo publicado aunque esté oculto o caducado —si no, no podría restituirlo—
pero no lo que un negocio todavía no ha enseñado a nadie.

**Saber si una es administradora, sin poder preguntar por otra**

`platform_admins` tiene ahora una política de SELECT limitada a la fila propia
y un `grant select (user_id)`. Se puede preguntar «¿soy administradora?» y nada
más. Exponer la función de `private` habría repetido el error que corrigió la
Fase 1: aceptaba un uid cualquiera.

**`/admin` responde 404, no 403**

Un 403 confirmaría que la ruta existe. Mismo criterio que el panel de negocio.
Y es presentación: aunque alguien se saltara la comprobación, no vería nada.

**Límite conocido**

El antiduplicado impide repetir la misma denuncia, no abrir muchas distintas.
Es el mismo problema de frecuencia que la analítica y se resuelve en el mismo
sitio: el borde, en la Fase 8.

**Comprobado con pruebas reales contra la API y contra la aplicación**

- Las cuatro funciones `admin_*`: 401 para un anónimo, 403 para un usuario con
  sesión, 403 para el dueño de otro negocio.
- La dueña no puede escribir `businesses.status`, `businesses.is_verified`,
  `posts.is_hidden` ni `posts.created_by` (42501), y sí puede seguir editando
  el título de su publicación.
- Nadie escribe `moderation_actions` a mano, ni siquiera un administrador.
- Ni la administración cierra una denuncia con un PATCH directo.
- No se puede firmar una denuncia en nombre de otro, ni denunciar algo que no
  se puede ver, ni apuntar al negocio y a la publicación a la vez.
- Rechazar o suspender sin motivo se rechaza en la base de datos (23514), y
  también al enviar el formulario.
- No se puede verificar un negocio sin publicar.
- Una publicación retirada desaparece para el público y para otros usuarios
  con sesión, y la siguen viendo su equipo (con el motivo) y la
  administración.
- `/admin` y sus cuatro pantallas responden 404 sin sesión y con la sesión de
  un usuario que no es administrador.
- La cadena completa sin JavaScript: enviar el formulario de decisión aprueba
  el negocio y su perfil público pasa de 404 a 200; el mismo envío hecho por
  quien no es administrador no cambia nada.

---

## 14. Qué añadió la Fase 8

**El borde era el sitio equivocado**

Las Fases 4 y 6 anotaron la misma deuda: «limitar la frecuencia en el borde»,
obligatorio antes de facturar por las métricas. Al implementarlo, la primera
comprobación tumbó el plan: **25 peticiones anónimas directas a PostgREST, con
la clave publicable que está en el HTML de cualquier página, subieron la
audiencia de un negocio de 16 personas a 41**. Ninguna pasó por la aplicación,
así que ningún límite puesto en la aplicación las habría visto.

El problema no era la frecuencia. Era que `anon` podía escribir en absoluto.

**La escritura exige un secreto del servidor**

`analytics_events` y `content_reports` solo aceptan filas que lleguen con la
cabecera `x-qhh-write`, comprobada por `private.trusted_writer()` contra
`private.app_secrets`. La cabecera se añade en la fábrica del cliente de
servidor, no en cada llamada: «acordarse de ponerla» no es una garantía. El
cliente de navegador no la lleva y no debe llevarla.

Exigirlo no cerró ningún camino legítimo, y se comprobó antes de hacerlo: toda
la escritura ya salía del servidor, y en todo el código no hay ni un solo uso
del cliente de navegador.

La función falla cerrada si la cabecera no viene, si `request.headers` no está
definido o si el secreto no está puesto.

Ver [ADR 0021](decisions/0021-escritura-de-confianza.md).

**El secreto no concede nada por sí mismo**

No es la clave de servicio y no la sustituye. Sin él no se puede escribir; con
él tampoco se puede hacer nada que la política no permitiera ya. El negocio
sigue teniendo que ser visible, el autor de una denuncia sigue siendo
`auth.uid()`, y la lectura no cambia en absoluto.

**Un `catch` que no tragaba nada**

`recordEvent` envolvía el insert en un `try/catch` vacío, pero `insert()` no
lanza: devuelve el error. Ese `catch` no capturaba nada, solo lo parecía. Ahora
se mira el error: el duplicado sigue en silencio porque es el caso normal, y
cualquier otro se escribe en el registro del servidor. Sin eso, un secreto mal
configurado dejaría la analítica muda sin que nadie se enterara.

**Cabeceras de seguridad**

`nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
`Permissions-Policy` con la geolocalización abierta solo para el propio sitio,
y una CSP mínima: `frame-ancestors 'none'`, `base-uri 'self'`,
`form-action 'self'`.

La CSP **completa** —la que limita de dónde puede venir un script— no está, y
es deliberado: Next.js inyecta scripts en línea para arrancar la hidratación,
así que una CSP útil necesita un `nonce` por petición generado en el proxy y
propagado a cada render. Mal hecha deja la aplicación en blanco sin que nadie
se entere. Lo que sí se puede afirmar sin nonce es lo que está puesto.

**El sitemap usa un cliente anónimo**

`createPublicClient()`, sin cookies y sin sesión. Usar el cliente normal sería
un error silencioso: leería la sesión de quien provocó la regeneración y podría
publicar en el sitemap un negocio que solo ve su equipo. Comprobado: el sitemap
lista los dos negocios aprobados y no el pendiente.

**Lo que queda, ya en su sitio correcto**

Alguien puede conducir la aplicación en bucle rotando la cookie de visitante.
El coste cambió de orden —una carga de página completa por persona falsa, no
una petición barata a la API— pero acotarlo es una regla de frecuencia por IP
en el firewall del despliegue. Es control de coste y de abuso, **no integridad
de la métrica**: eso ya está resuelto. Ver [`DEPLOY.md`](DEPLOY.md), paso 7.

**Comprobado con pruebas reales**

- 10 escrituras anónimas directas a `analytics_events`: las 10 rechazadas
  (42501), y la audiencia no se movió.
- Tener cuenta no da derecho a escribir: 403.
- Inventarse el valor de la cabecera: 401.
- Denunciar directamente contra la API: 403.
- Una visita real por la aplicación sí cuenta, y el clic de contacto también.
- Denunciar desde el formulario del perfil sigue funcionando.
- Arrancando con el secreto equivocado, el servidor lo dice en cada evento:
  `[analytics] evento descartado (42501)`.

---

## 15. Contraseñas filtradas

La opción **Leaked password protection** de Supabase es de plan Pro y este
proyecto está en el gratuito, así que la comprobación la hace la aplicación:
`src/features/auth/leaked-password.ts`, contra la API pública de
HaveIBeenPwned, al registrarse y al cambiar la contraseña.

**La contraseña no sale del servidor.** Se envían los 5 primeros caracteres de
su SHA-1, el servicio devuelve entre 800 y 2.000 sufijos con ese prefijo, y la
comparación se hace aquí. Con la cabecera `Add-Padding`, todas las respuestas
tienen un tamaño parecido, así que el número de resultados no delata el
prefijo consultado.

De paso, el mínimo sube de 8 a 10 caracteres y **no** se exigen mayúsculas,
dígitos ni símbolos: es la recomendación del NIST SP 800-63B, que prefiere
longitud más comprobación contra filtraciones a unas reglas de composición que
empujan a `Password1!`.

**Lo que no cubre.** Vive en nuestras Server Actions, no en el servidor de
autenticación, así que quien llame a la API de Supabase directamente con la
clave publicable se la salta —igual que se salta el mínimo de longitud—. Solo
podría debilitar su propia cuenta, y no gana ningún acceso. Para que al menos
la longitud se aplique venga de donde venga, el mínimo del panel de Supabase
se sube también a 10.

Si algún día se pasa a Pro: activar la casilla y **borrar el módulo**, no
dejar los dos.

Ver [ADR 0023](decisions/0023-contrasenas-filtradas.md).

**Comprobado en el formulario real**

- `Abc12345` → rechazada por longitud.
- `Contrasena123` → rechazada por filtrada (13.019 apariciones).
- `correcthorsebatterystaple` → rechazada por filtrada (4.173), aunque tiene
  25 caracteres y pasaría cualquier regla de composición.
- `Panaderia-Chepa-2026-xK9` → aceptada.

## 16. Qué añadió la Fase 9

**El plan lo decide la plataforma, y el negocio no puede escribirlo**

`subscriptions` no tiene privilegio de escritura para `anon` ni para
`authenticated`. Registrar y anular un pago pasa por `admin_add_subscription`
y `admin_void_subscription`, `SECURITY DEFINER` con las mismas garantías que
las funciones de la Fase 7: `private.require_platform_admin()` en la primera
línea, alcance acotado, nada de SQL dinámico. El rastro es la propia fila:
`created_by`, y al anular, `voided_by` y el motivo. Un pago no se borra.

Los avisos del linter sobre estas dos funciones son los mismos que los de la
Fase 7, esperados por el mismo motivo.

Leer los pagos sí está permitido al equipo del negocio y a la administración,
por RLS.

**Los límites del plan se aplican en la base de datos**

Un límite solo en el formulario lo salta cualquiera con la clave publicable.
Los aplican triggers `SECURITY DEFINER` en `posts` y `products`, que cuentan
sin RLS para que un editor no pueda esquivar el recuento, con un candado
consultivo por negocio contra las altas simultáneas. Comprobado contra la
base real, dentro de una transacción deshecha: la cuarta publicación vigente,
la segunda promoción, el undécimo producto, publicar un borrador sin sitio y
convertir una novedad en promoción fallan con `QH402`; con un periodo Pro en
vigor, las mismas operaciones pasan.

**La audiencia de Pro se niega en la función, no en la pantalla**

`business_audience_daily` y `business_contact_methods` comprueban el plan
después de la autorización, y `business_audience_totals` recorta el periodo a
7 días. Pedirlas directamente a PostgREST con un negocio Gratis devuelve
`QH402`, igual que desde la aplicación.

Ver [ADR 0025](decisions/0025-planes-y-cobro-manual.md).

**El aviso de caducidad lee correos, así que solo lo atiende el servidor**

`plan_expiry_notices_due()` devuelve el correo del dueño, que vive en
`auth.users`. Es `SECURITY DEFINER` y la puede llamar `anon` —la tarea
diaria no tiene sesión—, pero su primera línea es `private.trusted_writer()`:
sin el secreto de `x-qhh-write` responde 42501. Comprobado desde fuera con la
clave publicable, sin cabecera y con una inventada. `mark_plan_expiry_notice_sent()`
tiene la misma guarda. `plan_expiry_notices` solo la lee la administración.

La ruta `/api/cron/avisos-de-plan` exige además `Authorization: Bearer
<CRON_SECRET>`, comparado en tiempo constante, y sin `CRON_SECRET` no atiende
a nadie. Su respuesta no incluye correos ni nombres. Ver
[ADR 0029](decisions/0029-aviso-de-caducidad.md).

## 17. Revisión general del 2026-10-15

Revisión completa tras publicar el rediseño «la hoja de hoy» (ADR 0037):
dependencias, código, base de datos y la web en producción, mirada como la
miraría alguien de fuera con la clave publicable del HTML.

**Lo que se corrigió**

- **Next.js 16.3.5 → 16.4.2.** La versión publicada tenía avisos de seguridad
  abiertos: falsificación de peticiones del servidor (SSRF) en el optimizador
  de imágenes, envenenamiento de caché y fugas de modo borrador. `sharp`,
  `source-map-js` y `fast-uri` subieron con `npm audit fix`.
- **Redirección abierta tras entrar.** `safeRedirect` miraba que `next`
  empezara por `/` y no por `//`, pero el navegador quita tabuladores y lee
  `\` como `/`: `/login?next=/%09/sitio.com` llevaba fuera después de entrar,
  la jugada de manual para pedir la contraseña otra vez en una página falsa.
  Ahora la ruta se resuelve como la resolvería el navegador y se acepta solo
  si sigue en el sitio (y no empieza por `//` después de resolverse).
- **Enlace web de un negocio.** `z.url()` de Zod 4 acepta `javascript:` y
  `data:`. El esquema exige ahora `http(s)` y un dominio, y el perfil solo pinta
  el enlace si empieza por `http(s)://`, porque la columna también se puede
  escribir directamente contra la API. React 19 ya bloqueaba `javascript:` al
  pintar; esto lo cierra antes.
- Fuera `X-Powered-By: Next.js` (`poweredByHeader: false`).
- `ReportarErrores` reconoce también por la pila los errores de extensiones del
  navegador. Los seis avisos de `M_ID` del 2026-10-14 no salen de nuestro
  código; lo más probable es que vinieran de una.

**La migración `20261016060000_revision_de_seguridad`**

Segundas cerraduras; RLS ya cerraba cada caso:

- Fuera `TRUNCATE`, `TRIGGER` y `REFERENCES` de `anon` y `authenticated` en
  todas las tablas, también para las tablas futuras. Los da Supabase por
  defecto y TRUNCATE no pasa por RLS.
- `anon` deja de tener INSERT, UPDATE y DELETE donde ninguna política se lo
  permitía (`business_hours`, `business_members`, `categories`,
  `product_categories`, `products`, `profiles`, y DELETE en `promotions`).
- CHECK en lo que se pinta como enlace o imagen: `website` es una web, y los
  logos, portadas, fotos y avatares vienen del Storage de Supabase.

**Lo que se comprobó y está bien**

- Desde fuera, con la clave publicable: `profiles`, `business_members`,
  `subscriptions`, `content_reports`, `moderation_actions` y `app_errors`
  devuelven vacío; `platform_admins`, `analytics_events` y
  `plan_expiry_notices` responden 42501. Ningún negocio sin aprobar ni
  publicación sin publicar se ve.
- Las columnas que decide la plataforma (`status`, `is_verified`,
  `is_hidden`, el plan) no se pueden escribir; los límites del plan los
  aplican triggers.
- Storage: cinco cubos de solo imágenes (JPEG, PNG, WebP) con tamaño máximo, y
  escritura solo en la carpeta del propio negocio o usuario.
- Producción: HSTS, `nosniff`, `frame-ancestors 'none'`, `Referrer-Policy` y
  `Permissions-Policy`; `.env`, `.git`, los mapas de código y `/admin` no se
  sirven; la tarea diaria responde 401 sin su secreto. El modo muestra no se
  enciende en producción.
- Ninguna parte de la aplicación usa la clave secreta de Supabase.
- Vercel: ningún error de servidor en los últimos siete días.

**Lo que queda, a sabiendas**

- Los avisos del linter de Supabase sobre funciones `SECURITY DEFINER` que
  `anon` y `authenticated` pueden llamar son los esperados (secciones 13 y
  16): todas empiezan por `private.trusted_writer()` o
  `private.require_platform_admin()`, y `free_plan_limits()` solo devuelve
  los límites públicos del plan Gratis.
- «Leaked password protection» sigue apagada porque es de plan Pro; lo hace la
  aplicación (sección 15). Quien llame a la API de Auth directamente con la
  clave publicable se la salta, pero solo puede ponerse una contraseña débil a
  sí mismo.
- `businesses.status_note` y `created_by` se leen en público. Para un negocio
  aprobado la nota es la de la aprobación y `created_by` es un identificador
  sin nada detrás que se pueda leer; quitarlos del público obliga a separar la
  consulta del perfil de la del panel.
- Los avisos de `npm audit` que quedan (`braces` por `fast-glob`) son de
  herramientas de desarrollo (ESLint, la CLI de shadcn) y no llegan a la web.
- Sin CSP de scripts (ver `next.config.ts`): necesita un nonce por petición.

## 18. Repaso del 2026-10-16

Tras quitar «Entrar» y «Promociones» de la navegación (ADR 0038) y publicar
la mecha del día (ADR 0039). Nada que corregir.

**Lo que traían los cambios**

- La redirección `/promociones` → `/hoy` es fija: no sale del sitio ni con
  `?next=//otro.com`, mayúsculas, barras dobles o rutas codificadas.
- La mecha no pinta nada que venga de fuera: las horas de lo que pasa hoy
  (públicas) se convierten en números antes de llegar al estilo, y una hora
  que no se entiende se descarta. La cookie `qhh_hoja` solo se compara con la
  fecha de hoy; no se pinta ni se reenvía.
- `?arrancar=1` y `?franja=` se ignoran en producción, como `?muestra=1`.

**Lo que se volvió a comprobar y sigue bien**

- Desde fuera, con la clave publicable: las tablas privadas devuelven vacío o
  42501; insertar, cambiar o borrar en `businesses`, `posts`, `products`,
  `profiles`, `business_members`, `categories`, `platform_admins`,
  `app_errors`, `analytics_events` y `content_reports` da 42501, y las
  funciones de administración y de avisos de plan responden «No autorizado».
- Producción: las mismas cabeceras de la sección 17 y sin `X-Powered-By`;
  `.env`, `.git`, `package.json` y los mapas de código no se sirven (404 y
  403); `/admin` da 404 sin sesión y el panel pide entrar; la tarea diaria
  responde 401 con un secreto falso.
- `/api/errores` descarta en silencio lo que mandan los programas, limita
  cada campo y la base no apunta más de 500 errores por hora.
- La migración `20261016060000_revision_de_seguridad` ya está en el historial.
- Recorrido de las 34 páginas públicas en móvil y ordenador: sin errores de
  consola ni enlaces internos rotos (los avisos de Google One Tap sin sesión
  en `/login` y `/registro` son normales). El cambio de día se probó en
  producción con la página abierta a medianoche.
- Vercel, sin errores de servidor en las últimas 24 horas; `app_errors`, sin
  errores nuevos desde el 2026-10-14.

**Sigue igual, a sabiendas:** lo de la sección 17. `braces` no tiene todavía
una versión corregida (el aviso GHSA-vfj7-8cjw-p6xm alcanza la última, 3.0.3)
y sigue sin llegar a la web.
