# 0012 — Privilegios por columna para los campos de moderación

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 2

## Contexto

Un negocio tiene campos que decide su equipo (nombre, contacto, horarios) y
campos que decide la plataforma: `status`, `is_verified`, `status_note` y el
`slug` de la URL.

Row Level Security decide **qué filas** puede tocar un usuario, no **qué
columnas**. Una política `for update using (es_del_equipo)` permite editar la
fila entera, incluidas esas columnas. Es decir: cualquier negocio podría
aprobarse y verificarse a sí mismo con una sola petición a la API.

## Decisión

Retirar el privilegio general y concederlo columna a columna:

```sql
revoke insert, update, delete on public.businesses from anon, authenticated;

grant insert (name, description, category_id, address, location, phone,
              whatsapp, website, instagram, facebook, logo_url, cover_url, id)
  on public.businesses to authenticated;

grant update (name, description, category_id, address, location, phone,
              whatsapp, website, instagram, facebook, logo_url, cover_url)
  on public.businesses to authenticated;
```

`status`, `is_verified`, `status_note`, `slug`, `created_by` y las marcas de
tiempo quedan fuera. Las rellenan triggers o la administración.

No se concede `delete`: un negocio se suspende, nunca se borra. Conservar la
fila mantiene la integridad de los productos, publicaciones y analítica que
colgarán de él.

## Alternativas consideradas

- **Solo RLS con `with check`**: se puede escribir una condición que compare la
  fila nueva con la vieja, pero hay que acertar en cada columna y en cada
  política. Un olvido es una escalada de privilegios silenciosa.
- **Trigger que revierta los cambios no permitidos**: funciona, pero el error
  llega tarde y es confuso; el privilegio lo impide antes de empezar.
- **Confiar en que la aplicación no envíe esos campos**: no es seguridad. La
  API de Supabase es pública y acepta peticiones directas.

## Consecuencias

- Intentar cambiar `status` o `is_verified` desde el cliente devuelve
  `42501 permission denied`, sin importar qué política haya.
- Cada columna nueva de `businesses` hay que añadirla explícitamente al `grant`
  si el negocio debe poder editarla. Es un paso más, y es el que obliga a
  pensar quién manda sobre ese dato.
- El patrón se repetirá en las tablas de las fases siguientes que tengan
  campos de moderación.

## Verificado

Probado contra la API con la sesión del propietario: autoaprobarse,
autoverificarse, cambiar el slug y borrar el negocio devuelven los cuatro
`42501`, mientras que editar el teléfono devuelve `204`.
