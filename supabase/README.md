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

| Objeto                      | Creado en                            |
| --------------------------- | ------------------------------------ |
| `public.profiles`           | `20260915120000_auth_y_perfiles.sql` |
| `public.platform_admins`    | `20260915120000_auth_y_perfiles.sql` |
| Bucket `avatars`            | `20260915120000_auth_y_perfiles.sql` |
| `private.is_platform_admin` | `20260915120200_esquema_privado.sql` |

PostGIS está disponible en el proyecto (3.3.7) pero todavía no habilitada: se
activará en la migración que cree la tabla de negocios (Fase 2).

## Migraciones

El esquema se versiona como SQL en `migrations/`. Nunca se cambia el esquema a
mano desde el dashboard sin reflejarlo en una migración: el dashboard es para
mirar, no para modificar.

Las migraciones son **append-only**: una vez aplicada, no se edita. Si algo hay
que corregir, se añade otra encima. Por eso el endurecimiento de las funciones
de la Fase 1 son dos migraciones y no una corrección de la primera.

```bash
npx supabase login                               # una sola vez
npx supabase link --project-ref yppodpymouneydmuqxtx

npx supabase migration new nombre_descriptivo    # crea el archivo SQL
npx supabase db push                             # aplica al proyecto remoto
npm run db:types                                 # regenera los tipos
```

## Datos de prueba

`seed-dev.sql` crea dos cuentas ya confirmadas para poder probar sin depender
del correo. **Solo para desarrollo**; hay que borrarlas antes del lanzamiento.
Las credenciales están dentro del archivo.

## Reglas para cada migración

- Toda tabla nueva activa Row Level Security en la misma migración que la crea.
- Políticas explícitas para `SELECT`, `INSERT`, `UPDATE` y `DELETE`.
- Las funciones llevan `set search_path = ''` y referencias completamente
  cualificadas.
- Las funciones auxiliares de RLS van en el esquema `private`, no en `public`:
  `public` se publica como API REST.
- Índices para las columnas por las que se va a filtrar u ordenar.
- Después de aplicar, revisar los advisors de seguridad y de rendimiento.

### Avisos de los advisors aceptados

Estos dos aparecen siempre y son deliberados. Cualquier otro aviso hay que
tratarlo como un problema real:

- `platform_admins` tiene RLS activado sin políticas. Es justo lo que se busca:
  denegar todo acceso desde el cliente.
- `platform_admins.granted_by` no tiene índice. La tabla tendrá unas pocas
  filas y un índice ahí no aporta nada.

Ver [`../docs/SECURITY.md`](../docs/SECURITY.md) y
[`../docs/DATA-MODEL.md`](../docs/DATA-MODEL.md).
