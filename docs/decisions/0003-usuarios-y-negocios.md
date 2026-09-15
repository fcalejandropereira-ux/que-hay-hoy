# 0003 — La relación usuario–negocio vive en business_members

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 0

## Contexto

Un negocio de San Miguel puede tener varios encargados. Una misma persona puede
administrar más de un negocio (por ejemplo, dos sucursales o dos marcas). Y con
el tiempo hará falta distinguir quién puede publicar y quién puede editar los
datos fiscales o de contacto.

## Decisión

La relación entre usuarios y negocios se modela con una tabla propia,
`business_members`, con `user_id`, `business_id` y `role`
(`owner`, `manager`, `editor`).

**No** habrá un campo `business_id` dentro del perfil del usuario.

En la Fase 2 puede implementarse solo el rol `owner`; el resto de roles ya
tienen sitio sin cambiar el esquema.

## Alternativas consideradas

- **`business_id` en `profiles`**: un campo y listo. Pero limita a un negocio
  por usuario, no admite roles, y cambiarlo más tarde obligaría a migrar datos
  y a reescribir todas las políticas RLS que dependan de él.
- **Roles en el JWT**: rápido de leer, pero los datos del token se quedan
  obsoletos cuando cambia la pertenencia y complican la revocación.

## Consecuencias

- Toda política RLS sobre recursos de un negocio (productos, publicaciones,
  promociones, analítica) se expresa como: _el usuario actual es miembro de
  este negocio_. Una sola forma, repetida de manera consistente.
- La interfaz del negocio necesita un selector de negocio activo cuando el
  usuario administra más de uno. Se contempla desde la Fase 2.
- Invitar a un compañero a administrar el negocio es, más adelante, insertar
  una fila: no requiere rediseño.
