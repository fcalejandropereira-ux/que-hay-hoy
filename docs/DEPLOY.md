# Despliegue y lanzamiento

Guion para poner «¿Qué hay hoy?» en producción. Se sigue de arriba abajo; cada
paso dice qué comprobar antes de pasar al siguiente.

## El proyecto de Supabase

Se decidió **reutilizar el proyecto existente** (`que-hay-hoy`,
`yppodpymouneydmuqxtx`) como producción, en vez de crear uno nuevo: el plan
gratuito de la organización permite dos proyectos y los dos estaban ocupados.

Consecuencias que conviene tener presentes:

- **No hay entorno de desarrollo separado.** Lo que se pruebe en local escribe
  en la misma base de datos que usarán los negocios reales.
- **Los datos de prueba están dentro** y hay que borrarlos (paso 5), no basta
  con no mirarlos.
- Si algún día hace falta separar los entornos, es crear el proyecto nuevo,
  aplicar las migraciones y cambiar dos variables de entorno. El esquema entero
  vive en `supabase/migrations/`, así que el coste es bajo.

---

## 0. Lo que tiene que estar cerrado antes de abrir al público

| Asunto                                             | Estado                                                                      |
| -------------------------------------------------- | --------------------------------------------------------------------------- |
| Escritura de analítica solo desde nuestro servidor | Hecho (Fase 8, [ADR 0021](decisions/0021-escritura-de-confianza.md))        |
| Cabeceras de seguridad                             | Hecho (Fase 8)                                                              |
| `robots.txt` y `sitemap.xml`                       | Hecho (Fase 8)                                                              |
| Secreto de escritura rotado                        | Hecho (ya no vale el que está en GitHub)                                    |
| Proveedor de correo real                           | Hecho (paso 2, 2026-09-25, [ADR 0026](decisions/0026-correo-con-resend.md)) |
| Protección de contraseñas filtradas                | Hecho (Fase 8, [ADR 0023](decisions/0023-contrasenas-filtradas.md))         |
| Cuenta de administración real                      | Hecho (paso 4, 2026-09-17)                                                  |
| Borrar las cuentas de prueba                       | Hecho (paso 5, 2026-09-17)                                                  |
| Límite de frecuencia por IP en el borde            | Hecho (paso 7, 2026-09-17)                                                  |

---

## 1. Vercel, con el sitio protegido

Se despliega **antes** de limpiar los datos de prueba, y no después: verificar
un despliegue contra una base de datos vacía no demuestra casi nada. Para que
eso no signifique enseñar negocios inventados a nadie, el sitio debía arrancar
con la protección de despliegue de Vercel activada y abrirse en el paso 8.

Ver el paso 3 para las variables de entorno.

### «Standard Protection» no cierra el sitio

Comprobado el 2026-09-17, y no era lo que parecía. Con
`ssoProtection.deploymentType = "all_except_custom_domains"` —lo que el panel
llama **Standard Protection**— Vercel protege:

- las URLs generadas de cada despliegue (`que-hay-<hash>-<cuenta>.vercel.app`),
- el alias de rama (`que-hay-hoy-git-main-<cuenta>.vercel.app`),

y **no el dominio de producción del proyecto**, ni siquiera cuando es un
`.vercel.app` que asignó Vercel. Medido: las dos primeras devuelven 302 al muro
de Vercel y `que-hay-hoy-three.vercel.app` devuelve **200 a cualquiera**.

«Custom domains» ahí no quiere decir «los dominios que tú compraste»: quiere
decir **todos los dominios asignados al proyecto**, y el de producción es uno.

Para cerrarlo de verdad habría que poner **All Deployments** (`"all"`).

**No se hizo: el 17/09/2026 se decidió dejar el sitio abierto.** El riesgo
que justificaba cerrarlo —enseñar negocios inventados— ya no existe, porque
el paso 5 vació la base. Lo que queda abierto es una plataforma vacía que
nadie conoce todavía.

Eso reordena lo que falta, y conviene tenerlo claro:

- **El correo deja de ser el último paso y pasa a ser el urgente.** Con el
  sitio cerrado, quien no recibía el correo de confirmación era uno mismo
  probando. Abierto, es cualquiera que llegue, se registre y se vaya pensando
  que la web está rota.
- **El límite de frecuencia del paso 7 ya tiene tráfico que limitar.** Sigue
  sin ser imprescindible mientras no haya métricas que facturar, pero deja de
  ser hipotético.

Lo que sí sigue en pie es el aviso del paso 6, que es la otra cara de lo mismo:
con Standard Protection, conectar un dominio propio lo deja abierto desde el
primer minuto.

---

## 2. Auth

En el panel de Supabase, **Authentication**:

- **URL Configuration** → `Site URL` con el dominio real, y en
  `Redirect URLs` añadir `https://<dominio>/auth/callback`. Sin esto, los
  enlaces de confirmación y de recuperación de contraseña llevan a localhost.
- **Providers → Email** → activar un SMTP propio. El SMTP integrado de
  Supabase está limitado a unos pocos correos por hora y **no sirve para
  producción**: a partir del límite, quien se registre no recibe nada y no
  sabrá por qué.
  _Hecho el 2026-09-25 con Resend y el dominio `quehayhoysv.com`, que de
  momento solo sirve para el correo ([ADR 0026](decisions/0026-correo-con-resend.md)):
  `smtp.resend.com:465`, usuario `resend`, remitente
  `no-responder@quehayhoysv.com`. La contraseña es una clave de Resend de
  solo envío y vive únicamente en el panel de Supabase._
- **Emails → Templates** → pegar las plantillas de
  [`supabase/templates/`](../supabase/templates/README.md), con sus asuntos.
  Las de Supabase vienen en inglés. _Las del 2026-09-25 usan `token_hash`:
  el enlace funciona aunque se abra en otro navegador que el del registro._
- **Providers → Email → Minimum password length** → ponerlo en **10**.
  _Hecho el 2026-09-17. Comprobado llamando a `/auth/v1/signup` directamente,
  saltándose nuestro formulario: 8 y 9 caracteres devuelven **422**
  `weak_password` con «Password should be at least 10 characters»._
  Nuestro formulario ya lo exige, pero esto lo aplica el servidor de
  autenticación, así que cubre también a quien llame a la API directamente.

**Leaked password protection no se toca**: es de plan Pro y este proyecto está
en el gratuito. Lo hace la aplicación por su cuenta contra HaveIBeenPwned
([ADR 0023](decisions/0023-contrasenas-filtradas.md)), así que el advisor de
Supabase seguirá marcándolo en cada revisión y ese aviso es esperado.

**Comprobar:** registrarse con una dirección real y recibir el correo; y que
`Contrasena123` sea rechazada con el mensaje de contraseña filtrada.

### Entrar con Google

El código ya está (2026-10-03): el botón «Continuar con Google» aparece solo
en `/login` y `/registro` cuando Supabase dice que Google está activo
(`features/auth/google.ts`, que pregunta cada cinco minutos). Lo que falta es
de panel.

**En Google Cloud** ([console.cloud.google.com](https://console.cloud.google.com)),
con la cuenta que vaya a ser la dueña:

1. Crear un proyecto, por ejemplo «Que Hay Hoy».
2. **Google Auth Platform → Branding** (antes «OAuth consent screen»):
   - Nombre de la app: `¿Qué hay hoy?`. Correo de asistencia: el de la
     plataforma.
   - Página principal `https://quehayhoysv.com`, política de privacidad
     `https://quehayhoysv.com/privacidad`, términos
     `https://quehayhoysv.com/terminos`.
   - Dominios autorizados: `quehayhoysv.com` y
     `yppodpymouneydmuqxtx.supabase.co`. `supabase.co` a secas no lo acepta:
     es un dominio compartido. Si el segundo tampoco entra, basta el
     primero con los permisos básicos.
   - Logo: `scripts/marca/logo-google-120.png`. Con logo, Google exige
     verificar la marca, y para eso el dominio tiene que estar verificado en
     Search Console con la misma cuenta. Hecho el 2026-10-05: la marca salió
     verificada al momento, con los dos dominios autorizados.
3. **Audience**: tipo **External**, y **Publish app** para pasarla a
   producción. Con solo nombre y correo (los permisos por defecto) no hace
   falta verificación. En modo prueba solo entran las cuentas de la lista de
   probadores.
4. **Clients → Create client → Web application**:
   - Authorized JavaScript origins: `https://quehayhoysv.com`,
     `https://www.quehayhoysv.com`, `http://localhost:3000` y
     `http://localhost` (Google pide los dos de localhost). Los usa el botón
     oficial: sin el origen de la página, sale pero falla al pulsarlo.
   - Authorized redirect URIs:
     `https://yppodpymouneydmuqxtx.supabase.co/auth/v1/callback`. Es la de
     Supabase, no la de la web: Google vuelve a Supabase, y Supabase a
     `/auth/callback`.
5. Copiar el **Client ID** y el **Client secret**.

**En Supabase**, Authentication:

6. **Sign In / Providers → Google** → activar, pegar el Client ID y el
   Client secret, y guardar.
7. **URL Configuration → Redirect URLs** debe tener
   `https://quehayhoysv.com/auth/callback` (ya está por los correos). Para
   probar en local, añadir también `http://localhost:3000/auth/callback`.

**Comprobar:** en cinco minutos como mucho aparece el botón en `/login`.
Entrar con una cuenta de Google que no tenga cuenta en la web: debe llevar
al onboarding con el nombre de Google ya puesto
(`20261003194904_nombre_desde_google`). Con una que ya tenga cuenta por
correo, entra en esa misma cuenta: Supabase las une por el correo.

**El botón oficial y One Tap** (2026-10-04, ADR 0034). Con lo anterior,
Google enseña «para continuar a yppodpymouneydmuqxtx.supabase.co». Para que
diga quehayhoysv.com:

8. En Vercel, variable `NEXT_PUBLIC_GOOGLE_CLIENT_ID` = el mismo Client ID
   del paso 5 (Production y Preview), y volver a desplegar. En local, en
   `.env.local`.
9. En Supabase, **Providers → Google**, ese Client ID tiene que estar en
   «Client IDs» (es el mismo, ya está) y «Skip nonce checks» apagado.

**Comprobar:** en `/login` sale el botón de Google (con la foto de la cuenta
si ya hay una abierta en el navegador) y, en un navegador con sesión de
Google, el aviso de One Tap. La ventana dice quehayhoysv.com. Sin la
variable, o si el script de Google no carga, sale el botón de antes y todo
funciona igual.

---

## 3. Variables de entorno en Vercel

1. Importar el repositorio. Framework: Next.js, detectado solo.
2. Variables de entorno (Production y Preview):

   | Variable                               | Valor                                               |
   | -------------------------------------- | --------------------------------------------------- |
   | `NEXT_PUBLIC_SUPABASE_URL`             | la del proyecto `que-hay-hoy`                       |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | la del proyecto `que-hay-hoy`                       |
   | `NEXT_PUBLIC_SITE_URL`                 | la URL del despliegue                               |
   | `QHH_WRITE_TOKEN`                      | el secreto rotado, el mismo que hay en `.env.local` |

   `QHH_WRITE_TOKEN` **no** lleva el prefijo `NEXT_PUBLIC_`, y no debe
   llevarlo nunca: ese prefijo es justo lo que haría que Next.js lo
   empaquetara en el JavaScript del navegador.

3. Desplegar.

**Comprobar:** `https://<dominio>/api/health` responde `{"status":"ok"}`.

Si falta `QHH_WRITE_TOKEN`, la aplicación **no arranca** y lo dice con nombre
y apellidos. Es deliberado: es preferible a arrancar y perder la analítica en
silencio.

---

## 4. Cuenta de administración real

Va **antes** de limpiar, porque limpiar borra la de prueba y sin ninguna otra
la plataforma se queda sin quien la administre.

1. Registrarse por el flujo normal con una dirección real y confirmar el correo.
2. Conceder el rol:

   ```sql
   insert into public.platform_admins (user_id, note)
   values ('<uuid del usuario>', 'Administración de la plataforma');
   ```

3. Comprobar que esa cuenta entra en `/admin`.

No hay pantalla para esto y no debe haberla: conceder el rol que puede retirar
contenido de cualquiera es lo único que sigue exigiendo la clave de servicio.

---

## 5. Borrar los datos de prueba — hecho el 2026-09-17

Como el proyecto de desarrollo se reutiliza como producción, esto **no era
opcional**: dentro había cuatro negocios inventados y tres cuentas cuya
contraseña estaba escrita en el repositorio, una de ellas con permiso para
retirar contenido de cualquiera.

Se ejecutó `supabase/limpiar-datos-de-prueba.sql`, que empieza contando los
administradores reales que quedarían y aborta si son 0. Quedó **una cuenta**
—la de administración— y las 18 categorías, que son datos de referencia.

`supabase/seed-dev.sql` se borró del repositorio en el mismo commit.

### Dos cosas que el guion no preveía

**Los negocios creados a mano.** El script nombraba los tres del seed. El
cuarto lo había creado el administrador probando el alta, y como
`businesses.created_by` es `on delete set null`, borrar a su dueño lo habría
dejado sin dueño y sin nadie capaz de tocarlo. Al reutilizar esto, mirar qué
hay de verdad en `businesses` antes de fiarse de la lista.

**Los archivos subidos.** `storage.objects` no tiene clave ajena contra
`businesses` ni contra `auth.users`, así que los logos y portadas de los
negocios borrados sobreviven como huérfanos, todavía servidos por su URL
pública. Hay que borrarlos desde **Storage** en el panel. Con SQL no vale:
borrar la fila deja el archivo en el almacén y encima invisible en el panel.

---

## 6. Dominio — hecho el 2026-09-26

Añadirlo en Vercel y apuntar los DNS. Después, volver al paso 2 y actualizar
`Site URL` y `Redirect URLs`, y al paso 3 y actualizar `NEXT_PUBLIC_SITE_URL`:
los tres tienen que decir lo mismo o los correos de auth llevarán al sitio
equivocado.

Cómo quedó:

- **`quehayhoysv.com`** es la dirección de la web. `www.quehayhoysv.com`
  redirige a ella con un 308, configurado en el dominio del proyecto.
- **`que-hay-hoy-three.vercel.app` redirige** también, pero desde el proxy
  (`siteConfig.legacyHosts`): conserva ruta y consulta, así que siguen
  valiendo los enlaces ya compartidos y los de correos anteriores al cambio.
  Las vistas previas no se tocan.
- El DNS lo sirve Vercel. Los registros de Resend (`send`,
  `resend._domainkey`, `_dmarc`) conviven con los de la web sin tocarse.
- **`contacto@quehayhoysv.com`** (2026-10-14), el correo de `/privacidad` y
  `/terminos`. Recibe con ImprovMX (plan gratis), que lo reenvía al Gmail del
  titular: MX `mx1.improvmx.com` (10) y `mx2.improvmx.com` (20) en la raíz, y
  TXT `v=spf1 include:spf.improvmx.com ~all`. Se responde desde ese Gmail con
  «Enviar como» por `smtp.resend.com:465` (usuario `resend`, una clave de
  Resend propia, solo de envío), así que esas respuestas cuentan en el límite
  diario de Resend junto con los correos de la web. Sin los MX, contacto@
  deja de recibir sin avisar a nadie.
- `NEXT_PUBLIC_SITE_URL` vale `https://quehayhoysv.com` en los tres
  entornos. En las vistas previas también, a propósito: el cartel QR y los
  enlaces de los correos tienen que llevar a producción.
- En Supabase: `Site URL` = `https://quehayhoysv.com`, y en `Redirect URLs`
  se añade `https://quehayhoysv.com/**` sin quitar la dirección vieja.

**Variables que añadió la Fase 9** (ADR 0029), las dos solo en Production y
marcadas como sensibles: `RESEND_API_KEY` (clave de Resend con permiso solo
de envío en `quehayhoysv.com`) y `CRON_SECRET` (generado al azar; Vercel lo
manda a la tarea diaria). Se prueba la tarea con `vercel crons run
/api/cron/avisos-de-plan`.

---

## 7. Límite de frecuencia en el borde — hecho el 2026-09-17

Con la Fase 8, inflar las métricas ya no se puede hacer contra la API: hay que
conducir la aplicación, una carga de página completa por cada persona falsa
(ver [ADR 0021](decisions/0021-escritura-de-confianza.md)). Acotar **eso** es
control de coste y de abuso, y es lo que hace esta regla.

### Lo que permite el plan gratuito, medido

El panel deja crear reglas personalizadas, pero **solo una con límite de
frecuencia**. Comprobado el 2026-09-17, porque el mensaje de error engaña:

| Intento                                   | Resultado                                      |
| ----------------------------------------- | ---------------------------------------------- |
| Primera regla con `rate_limit`            | se crea                                        |
| Segunda regla con `rate_limit`, otra ruta | `Rate limiting is not available for this plan` |
| Regla sin `rate_limit` (un `deny` normal) | se crea                                        |

Es decir: lo que no está disponible es la **segunda**, no la primera. La
tercera fila es la que lo demuestra; sin ella parecería que el plan no admite
reglas en absoluto.

### La regla

Una sola, con las dos rutas en un grupo **O**:

```
vercel firewall rules add "Limite por IP de lo que cuenta metricas"   --condition '{"type":"path","op":"pre","value":"/negocios"}'   --or   --condition '{"type":"path","op":"pre","value":"/api/eventos"}'   --action rate_limit --rate-limit-window 60 --rate-limit-requests 60   --rate-limit-keys ip --rate-limit-algo fixed_window   --rate-limit-action deny --yes

vercel firewall publish
```

Las reglas se crean como **borrador**: `vercel firewall diff` para revisarlas y
`vercel firewall discard` para tirarlas. Nada se aplica hasta `publish`.

**Por qué esas dos rutas y no todo el sitio.** Son las únicas que alimentan la
audiencia: `/negocios` son las fichas, cuya carga cuenta una visita, y
`/api/eventos` es el clic de contacto. Limitar el resto solo añadiría
posibilidades de bloquear a alguien real sin proteger ninguna métrica.

**Por qué 60 por minuto.** Es una petición por segundo sostenida; nadie navega
así. Y cuenta solo páginas: las imágenes y los archivos del navegador van por
`/_next/`, que no encaja con la condición. Si contaran, 60 bloquearía a gente
real en una sola visita.

**Lo que se perdió al juntar las dos rutas.** El plan solo da una regla, así que
comparten contador. La idea original era 20/min para el contacto, más estricto
que para las fichas. Con una sola regla, el contacto queda en 60. Sigue siendo
un muro para un script y es lo mejor que permite el plan gratuito.

### Comprobado en producción

75 peticiones seguidas a `/negocios`, sin cookies para no registrar métricas:
**las 60 primeras HTTP 200, de la 61 en adelante HTTP 403.** Con esa IP ya
bloqueada, `/`, `/hoy`, `/categorias`, `/buscar` y `/api/health` seguían
respondiendo 200: la regla no toca nada más.

**Cuánto dura el bloqueo, medido dos veces y con resultados distintos**, que es
lo interesante:

- Reintentando cada 7 segundos: seguía bloqueado a los **84 s**.
- Sin reintentar, una sola comprobación a los 30 s: **recuperado**.

La diferencia es la explicación: en `fixed_window` **las peticiones rechazadas
también cuentan**. Quien insiste se mantiene fuera; quien para, vuelve dentro
de la misma ventana de 60 s. Es exactamente el comportamiento que se quiere:
castiga al script que machaca y apenas roza a una persona que refresca una vez
y espera.

---

## 8. Comprobación final

Este paso era «comprobar y abrir». Ya no: el sitio está abierto desde antes
de tiempo, sin querer, por lo que cuenta el paso 1. Lo que queda es la
comprobación, y ahora se hace sobre un sitio en la calle:

- [x] `/api/health` responde `ok` — 2026-09-17
- [x] `/` carga y enseña algo — 2026-09-17
- [x] `/robots.txt` apunta al sitemap del dominio real — 2026-09-17
- [x] `/sitemap.xml` lista los negocios aprobados y **ninguno** pendiente —
      2026-09-17, con la base ya vacía: 22 URLs, todas estáticas o de categoría
- [x] Escribir directamente a la API y que no cuele — 2026-09-17, **401** en
      `analytics_events` (42501, la política de RLS) y en `content_reports`
      (42501, privilegio denegado)
- [x] `QHH_WRITE_TOKEN` **coincide** con `private.app_secrets` — 2026-09-17.
      Esto no hacía falta esperarlo a tener un negocio: `today_view`, `search`
      y `category_view` no llevan `business_id`. Se visitaron `/hoy`,
      `/buscar` y una categoría con el mismo bote de cookies y la tabla pasó
      de 7 a 10 filas, una por página. La primera visita sin cookie **no**
      escribió nada, que es lo que dice el código. Los tres eventos de prueba
      se borraron después, por `id`.
- [x] Dar de alta un negocio y verlo en `/admin/negocios` — 2026-09-17,
      «Cafetería Pereira», dada de alta por el dueño desde el panel
- [x] Aprobarlo y comprobar que su perfil público pasa de 404 a 200 —
      2026-09-17. Sale además en el listado, en su categoría, en la portada,
      en Solo hoy y en la búsqueda
- [x] Visitar ese perfil y ver subir la audiencia — 2026-09-17, dos sesiones
      distintas, dos `business_view`. De paso, `business_audience_totals`
      **rechazó** la consulta hecha desde SQL con «No autorizado»: la
      autorización de la primera línea de la función se aplica incluso con
      acceso directo a la base
- [x] Registrarse, recibir el correo y confirmar — 2026-09-25, en
      producción, por el formulario de la web y con un navegador en modo
      móvil y un buzón ajeno: el correo llegó, el enlace abierto en el mismo
      navegador llevó a `/onboarding` con la sesión abierta.
      Abierto en **otro** navegador fallaba con «el enlace ya no es válido»
      aunque la cuenta quedaba confirmada; con las plantillas de
      `token_hash` funciona también ahí (comprobado). Ver
      [`supabase/templates/`](../supabase/templates/README.md).

Las nueve comprobaciones están hechas. Queda pegar las plantillas nuevas en
el panel (paso 2) para que el enlace funcione en cualquier navegador.

Lo que **ya no** cuelga de ella es el riesgo que de verdad importaba: que
`QHH_WRITE_TOKEN` no coincidiera con `private.app_secrets` y la audiencia se
quedara a cero sin avisar a nadie. `/api/health` solo dice que la variable
tiene valor, no que sea la correcta. Ya está comprobado que lo es, y sin
necesidad de ningún negocio.

De los eventos, `business_view` y `contact_click` siguen sin probarse en
producción, pero pasan por el mismo `recordEvent`, el mismo cliente y la misma
política de RLS que los tres que sí: lo único que cambia es que llevan
`business_id`.

La última es la que decide si las métricas valen algo:

```bash
curl -s -o /dev/null -w "%{http_code}\n" \
  -X POST "https://<ref>.supabase.co/rest/v1/analytics_events" \
  -H "apikey: <clave publicable>" -H "Content-Type: application/json" \
  -d '{"type":"business_view","business_id":"<uuid>","session_id":"11111111-1111-1111-1111-111111111111"}'
```

Tiene que devolver **401**. Si devuelve **201**, el secreto no está bien puesto
y cualquiera puede fabricar la audiencia de cualquier negocio.

---

## Qué hacer si algo va mal

| Síntoma                                   | Causa más probable                                                                                                                 |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| La app no arranca                         | Falta una variable de entorno; el mensaje dice cuál                                                                                |
| `/api/health` da `degraded`               | La URL o la clave de Supabase no corresponden al proyecto                                                                          |
| La audiencia se queda a cero              | `QHH_WRITE_TOKEN` no coincide con `private.app_secrets`. Los registros de Vercel lo dicen: `[analytics] evento descartado (42501)` |
| Los correos llevan a localhost            | `Site URL` en Supabase, o `NEXT_PUBLIC_SITE_URL` en Vercel                                                                         |
| Nadie recibe correos                      | Se quitó el SMTP propio, o la clave de Resend se revocó. Mirar **Emails** en Resend y los registros de Auth en Supabase            |
| Un negocio aprobado no sale en el sitemap | Se cachea una hora (`revalidate = 3600`)                                                                                           |
