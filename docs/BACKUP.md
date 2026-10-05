# Copias de seguridad

El plan gratuito de Supabase no guarda copias que se puedan restaurar. Esta es
la nuestra: **cada lunes a las 3:00 de la madrugada** (hora de San Miguel),
una tarea de GitHub Actions guarda la base de datos y las imágenes, y las
conserva **90 días**. Unas trece copias semanales, sin coste.

El flujo está en
[`.github/workflows/copia-de-seguridad.yml`](../.github/workflows/copia-de-seguridad.yml).

## Qué guarda

| Archivo                    | Qué lleva                                                        |
| -------------------------- | ---------------------------------------------------------------- |
| `base-de-datos/roles.sql`  | Los roles propios de la base de datos                            |
| `base-de-datos/schema.sql` | Tablas, funciones, triggers y políticas RLS                      |
| `base-de-datos/data.sql`   | Todas las filas, **cuentas de usuario incluidas** (`auth.users`) |
| `imagenes/<bucket>/`       | Logos, portadas, fotos de productos y publicaciones, avatares    |

El esquema ya está en `supabase/migrations/`, pero se copia igual: restaurar
de un solo sitio es más rápido y no depende de que las migraciones y la base
coincidan.

**No guarda** la configuración del panel de Supabase: plantillas de correo
(están en `supabase/templates/`), SMTP de Resend, URLs de redirección y
claves. Eso se vuelve a poner a mano siguiendo [`DEPLOY.md`](DEPLOY.md).

La copia lleva correos de personas y contraseñas cifradas. **El repositorio
tiene que seguir siendo privado.**

## Ponerlo en marcha (una sola vez)

En GitHub: **Settings → Secrets and variables → Actions → New repository
secret**.

1. **`SUPABASE_DB_URL`** (obligatorio). En el panel de Supabase, botón
   **Connect** → **Session pooler** → copiar la cadena y poner la contraseña
   de la base en lugar de `[YOUR-PASSWORD]`. Tiene que ser la del _Session
   pooler_: la conexión directa solo funciona por IPv6, y GitHub no lo tiene.
   Si nadie recuerda la contraseña, se cambia en **Project Settings →
   Database → Reset database password**. La web no la usa, así que cambiarla
   no rompe nada.
2. **`SUPABASE_S3_ACCESS_KEY_ID`** y **`SUPABASE_S3_SECRET_ACCESS_KEY`**
   (para las imágenes). En **Storage → Settings**, en el apartado de S3: **New
   access key**. Sin ellas la copia sale igual, pero solo con la base de
   datos, y GitHub lo avisa en cada ejecución.

Después, en la pestaña **Actions → Copia de seguridad → Run workflow**, para
hacer la primera sin esperar al lunes. Si falla, GitHub manda un correo a
quien configuró el flujo.

Puesto en marcha el 2026-10-05: la primera copia salió bien, con base de
datos e imágenes.

## La prueba de restauración

[`.github/workflows/prueba-de-restauracion.yml`](../.github/workflows/prueba-de-restauracion.yml)
se lanza sola después de cada copia que sale bien (y a mano, en **Actions →
Prueba de restauración → Run workflow**, con la última copia). Monta un
Supabase vacío dentro de GitHub, con la misma versión de Postgres que
producción, restaura la copia con los comandos de «Restaurar», y comprueba:

- que cada tabla tiene las mismas filas restauradas que en la copia;
- que cada imagen registrada en `storage.objects` está en la copia.

El resumen de la ejecución enseña la tabla de filas y el recuento de
imágenes. Si falla, GitHub manda un correo, como con la copia. No usa
ningún secreto: no se acerca a producción.

## Descargar una copia

**Actions → Copia de seguridad →** la ejecución de la fecha que interese →
**Artifacts → copia-AAAA-MM-DD**. Es un `.zip`.

## Restaurar

Sobre un proyecto de Supabase **nuevo y vacío** (nunca encima del de
producción), con su cadena de _Session pooler_ y `psql` instalado:

```bash
psql \
  --single-transaction \
  --variable ON_ERROR_STOP=1 \
  --file base-de-datos/roles.sql \
  --file base-de-datos/schema.sql \
  --command 'SET session_replication_role = replica' \
  --file base-de-datos/data.sql \
  --dbname "<cadena del proyecto nuevo>"
```

`session_replication_role = replica` apaga los triggers mientras se cargan
las filas: sin eso, los límites del plan Gratis (ADR 0025) y los cálculos de
`posts` se dispararían otra vez sobre datos que ya los cumplieron.

Las imágenes vuelven con la misma herramienta con que se copiaron, al revés:

```bash
aws s3 sync imagenes/<bucket> s3://<bucket> \
  --endpoint-url https://<ref-nuevo>.storage.supabase.co/storage/v1/s3
```

Los buckets tienen que existir antes; los crean las migraciones.

Después: cambiar `NEXT_PUBLIC_SUPABASE_URL` y la clave publicable en Vercel,
y repetir los pasos de panel de `DEPLOY.md`.

## Pendiente

- **Restaurar las imágenes** no se prueba: la prueba comprueba que están
  todas en la copia, no que vuelvan a subirse. Es `aws s3 sync` al revés.
- **Separar desarrollo de producción.** Hoy son el mismo proyecto
  (`README.md`), así que una prueba en local escribe en la base real.
