# Despliegue y lanzamiento

Guion para poner «¿Qué hay hoy?» en producción. Se sigue de arriba abajo; cada
paso dice qué comprobar antes de pasar al siguiente.

Lo que hay hoy en Supabase es el proyecto de **desarrollo**, con datos de
prueba y cuentas cuya contraseña está escrita en el repositorio. No se
convierte en producción: se crea uno nuevo.

---

## 0. Lo que tiene que estar cerrado antes de abrir al público

| Asunto                                             | Estado                                                               |
| -------------------------------------------------- | -------------------------------------------------------------------- |
| Escritura de analítica solo desde nuestro servidor | Hecho (Fase 8, [ADR 0021](decisions/0021-escritura-de-confianza.md)) |
| Cabeceras de seguridad                             | Hecho (Fase 8)                                                       |
| `robots.txt` y `sitemap.xml`                       | Hecho (Fase 8)                                                       |
| Proveedor de correo real                           | **Pendiente, paso 3**                                                |
| Protección de contraseñas filtradas                | **Pendiente, paso 3**                                                |
| Borrar las cuentas de prueba                       | **Pendiente, paso 6**                                                |
| Límite de frecuencia por IP en el borde            | **Pendiente, paso 7**                                                |

---

## 1. Proyecto de Supabase de producción

1. Crear un proyecto nuevo. Región: la más cercana a El Salvador
   (`us-east-1` es la opción razonable hoy).
2. Guardar la contraseña de la base de datos en un gestor de contraseñas. No
   se puede volver a ver.
3. Aplicar **todas** las migraciones de `supabase/migrations/`, en orden
   alfabético, que es el cronológico.
4. **No** ejecutar `supabase/seed-dev.sql`.
5. Generar un secreto de escritura propio y guardarlo en los dos sitios:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```

   ```sql
   update private.app_secrets
   set value = '<el valor generado>', updated_at = now()
   where key = 'write_token';
   ```

   El valor que trae la migración es de desarrollo. Si se deja, el secreto que
   protege la analítica está publicado en GitHub.

**Comprobar:** `select count(*) from public.categories;` devuelve 18, y
`select value from private.app_secrets;` no devuelve el valor de la migración.

---

## 2. Primera cuenta de administración

Todavía no hay correo configurado, así que esto va antes del paso 3 solo si se
confirma la cuenta a mano. Si no, hacerlo después del 3.

1. Registrarse por el flujo normal en el sitio ya desplegado (paso 4).
2. Conceder el rol:

   ```sql
   insert into public.platform_admins (user_id, note)
   values ('<uuid del usuario>', 'Administración de la plataforma');
   ```

No hay pantalla para esto y no debe haberla: conceder el rol que puede retirar
contenido de cualquiera es lo único que sigue exigiendo la clave de servicio.

---

## 3. Auth

En el panel de Supabase, **Authentication**:

- **URL Configuration** → `Site URL` con el dominio real, y en
  `Redirect URLs` añadir `https://<dominio>/auth/callback`. Sin esto, los
  enlaces de confirmación y de recuperación de contraseña llevan a localhost.
- **Providers → Email** → activar un SMTP propio. El SMTP integrado de
  Supabase está limitado a unos pocos correos por hora y **no sirve para
  producción**: a partir del límite, quien se registre no recibe nada y no
  sabrá por qué.
- **Policies** → activar **Leaked password protection**. Comprueba la
  contraseña contra HaveIBeenPwned. Está desactivada hoy y los advisors lo
  avisan en cada revisión.

**Comprobar:** registrarse con una dirección real y recibir el correo; y que
`Contraseña123` sea rechazada por filtrada.

---

## 4. Vercel

1. Importar el repositorio. Framework: Next.js, detectado solo.
2. Variables de entorno (Production y Preview):

   | Variable                               | Valor                         |
   | -------------------------------------- | ----------------------------- |
   | `NEXT_PUBLIC_SUPABASE_URL`             | la del proyecto de producción |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | la del proyecto de producción |
   | `NEXT_PUBLIC_SITE_URL`                 | `https://<dominio>`           |
   | `QHH_WRITE_TOKEN`                      | el secreto del paso 1.5       |

   `QHH_WRITE_TOKEN` **no** lleva el prefijo `NEXT_PUBLIC_`, y no debe
   llevarlo nunca: ese prefijo es justo lo que haría que Next.js lo
   empaquetara en el JavaScript del navegador.

3. Desplegar.

**Comprobar:** `https://<dominio>/api/health` responde `{"status":"ok"}`.

Si falta `QHH_WRITE_TOKEN`, la aplicación **no arranca** y lo dice con nombre
y apellidos. Es deliberado: es preferible a arrancar y perder la analítica en
silencio.

---

## 5. Dominio

Añadirlo en Vercel y apuntar los DNS. Después, volver al paso 3 y actualizar
`Site URL` y `Redirect URLs`, y al paso 4 y actualizar `NEXT_PUBLIC_SITE_URL`:
los tres tienen que decir lo mismo o los correos de auth llevarán al sitio
equivocado.

---

## 6. Borrar los datos de prueba

Solo si el proyecto de producción es nuevo, esto no hace falta: no hay nada que
borrar. Si por lo que sea se reutilizó el de desarrollo, ejecutar
`supabase/limpiar-datos-de-prueba.sql`, que empieza comprobando que quede al
menos una cuenta de administración real.

Y en los dos casos: borrar `supabase/seed-dev.sql` del repositorio.

---

## 7. Límite de frecuencia en el borde

Con la Fase 8, inflar las métricas ya no se puede hacer contra la API: hay que
conducir la aplicación, una carga de página completa por cada persona falsa.
Lo que falta es acotar **eso**, que es control de coste y de abuso, no
integridad de la métrica (ver [ADR 0021](decisions/0021-escritura-de-confianza.md)).

En Vercel, **Firewall → Rate Limiting**, una regla por IP sobre
`/api/eventos/contacto` y sobre las rutas públicas. Un orden de magnitud
razonable para una ciudad: 60 peticiones por minuto y por IP.

Es configuración del despliegue y no código a propósito: un límite en memoria
no funciona cuando hay varias instancias, y meterlo en la base de datos
significa escribir en cada lectura.

**Obligatorio antes de facturar por las métricas (Fase 9).**

---

## 8. Comprobación final, ya en el dominio real

- [ ] `/api/health` responde `ok`
- [ ] `/` carga y enseña algo
- [ ] `/robots.txt` apunta al sitemap del dominio real
- [ ] `/sitemap.xml` lista los negocios aprobados y **ninguno** pendiente
- [ ] Registrarse, recibir el correo y confirmar
- [ ] Dar de alta un negocio y verlo en `/admin/negocios`
- [ ] Aprobarlo y comprobar que su perfil público pasa de 404 a 200
- [ ] Visitar ese perfil desde otro navegador y ver subir la audiencia
- [ ] Escribir directamente a la API y que no cuele (abajo)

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
| Nadie recibe correos                      | Sigue puesto el SMTP integrado de Supabase                                                                                         |
| Un negocio aprobado no sale en el sitemap | Se cachea una hora (`revalidate = 3600`)                                                                                           |
