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

## Estado

**La base de datos está vacía.** No hay tablas, ni políticas, ni buckets de
Storage. El primer esquema llega con la Fase 1 (auth y perfiles).

La extensión PostGIS está disponible en el proyecto (3.3.7) pero todavía no
habilitada: se activará en la migración que cree la tabla de negocios.

## Migraciones

El esquema se versiona como SQL en `migrations/`. Nunca se cambia el esquema a
mano desde el dashboard sin reflejarlo en una migración: el dashboard es para
mirar, no para modificar.

```bash
npx supabase login                               # una sola vez
npx supabase link --project-ref yppodpymouneydmuqxtx

npx supabase migration new nombre_descriptivo    # crea el archivo SQL
npx supabase db push                             # aplica al proyecto remoto
npm run db:types                                 # regenera los tipos
```

## Reglas para cada migración

- Toda tabla nueva activa Row Level Security en la misma migración que la crea.
- Políticas explícitas para `SELECT`, `INSERT`, `UPDATE` y `DELETE`.
- Índices para las columnas por las que se va a filtrar u ordenar.
- Después de aplicar, revisar los advisors de seguridad y de rendimiento del
  proyecto.

Ver [`../docs/SECURITY.md`](../docs/SECURITY.md) y
[`../docs/DATA-MODEL.md`](../docs/DATA-MODEL.md).
