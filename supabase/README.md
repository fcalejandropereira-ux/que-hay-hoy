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

| Objeto                      | Migración                    |
| --------------------------- | ---------------------------- |
| `public.profiles`           | `...120000_auth_y_perfiles`  |
| `public.platform_admins`    | `...120000_auth_y_perfiles`  |
| Bucket `avatars`            | `...120000_auth_y_perfiles`  |
| Esquema `private`           | `...120200_esquema_privado`  |
| `public.categories`         | `...130000_categorias`       |
| `public.businesses`         | `...130100_negocios`         |
| `public.business_members`   | `...130100_negocios`         |
| `public.business_hours`     | `...130100_negocios`         |
| Buckets de logos y portadas | `...130200_storage_negocios` |

Extensiones habilitadas: `postgis` 3.3.7 y `unaccent`, ambas en el esquema
`extensions`.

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

Mientras no exista el panel de administración (Fase 7), los negocios se
aprueban desde el SQL editor de Supabase. Es deliberado que no se pueda hacer
desde la aplicación: cambiar `status` requiere la clave secreta.

```sql
update public.businesses
set status = 'approved', is_verified = false
where slug = 'el-slug-del-negocio';
```

Para verificar un negocio ya aprobado, `set is_verified = true`. Para rechazar
o suspender, `set status = 'rejected'` o `'suspended'` y, si procede, un
`status_note` explicando el motivo, que el negocio ve en su panel.

Para conceder acceso de administrador de plataforma:

```sql
insert into public.platform_admins (user_id, note)
values ('<uuid del usuario>', 'motivo');
```

## Datos de prueba

`seed-dev.sql` crea dos cuentas ya confirmadas para poder probar sin depender
del correo. **Solo para desarrollo**; hay que borrarlas antes del lanzamiento.
Las credenciales están dentro del archivo.

## Reglas para cada migración

- Toda tabla nueva activa Row Level Security en la misma migración que la crea.
- Políticas explícitas para `SELECT`, `INSERT`, `UPDATE` y `DELETE`, y **una
  sola política permisiva por rol y acción**: varias se evalúan todas en cada
  consulta.
- Si una tabla tiene campos que decide la plataforma y no el usuario, no basta
  con RLS: hay que retirar el privilegio de esas columnas. Ver
  [ADR 0012](../docs/decisions/0012-privilegios-por-columna.md).
- Las funciones llevan `set search_path = ''` y referencias cualificadas.
- Las funciones auxiliares de RLS van en el esquema `private`, no en `public`:
  `public` se publica como API REST.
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

### Nota sobre inserciones en lote

PostgREST exige que todos los objetos de un array de inserción tengan
**exactamente las mismas claves**; si no, responde
`PGRST102 All object keys must match`. Al insertar varias filas hay que
rellenar con `null` las columnas que falten en alguna.

### Avisos de los advisors aceptados

Deliberados. Cualquier otro aviso hay que tratarlo como un problema real:

- `platform_admins` tiene RLS activado sin políticas: es justo lo que se busca,
  denegar todo acceso desde el cliente.
- `platform_admins.granted_by` no tiene índice: la tabla tendrá unas pocas
  filas y un índice ahí no aporta nada.
- Índices "sin usar": existen para cuando haya volumen real. Con un puñado de
  filas de prueba, PostgreSQL recorre la tabla entera porque es más rápido.

Ver [`../docs/SECURITY.md`](../docs/SECURITY.md) y
[`../docs/DATA-MODEL.md`](../docs/DATA-MODEL.md).
