# 0010 — Zod para validar la entrada del usuario

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 1

## Contexto

La Fase 1 trae los primeros formularios: registro, login, recuperación de
contraseña y perfil. Hay que validar correos, longitudes, coincidencia de
contraseñas y tamaños de archivo, y devolver errores campo a campo.

El ADR [0008](0008-validacion-de-entorno.md) dejó dicho que revisaríamos la
decisión de no usar una librería de esquemas cuando llegaran los formularios.
Ha llegado el momento.

## Decisión

Añadir **Zod** y usarlo dentro de las Server Actions. Cada feature define sus
esquemas en `schemas.ts` y la acción valida con `safeParse` antes de tocar la
base de datos.

Los errores se devuelven con `z.flattenError`, en el formato `FormState` que
define `src/lib/forms.ts`, y el formulario los muestra con `useActionState`.

**No** se añade `react-hook-form` ni el componente `form` de shadcn/ui: los
formularios son HTML normal con Server Actions, así que funcionan aunque el
JavaScript no haya cargado y no duplican la validación en el cliente.

## Alternativas consideradas

- **Seguir validando a mano**: viable para un formulario, insostenible para
  cuatro con errores por campo, y fácil de olvidar en el siguiente.
- **Zod + react-hook-form**: mejor respuesta inmediata al escribir, pero obliga
  a mantener las reglas en dos sitios y convierte cada formulario en un
  componente de cliente.
- **Validar solo con los atributos de HTML** (`required`, `type="email"`): es
  una ayuda visual, no validación: se salta con una petición directa.

## Consecuencias

- Una sola fuente de verdad por formulario, en el servidor, que es donde debe
  estar. El navegador puede avisar antes, pero nunca es la validación real.
- Los límites de los esquemas tienen que coincidir con las restricciones CHECK
  de la base de datos. Cuando cambien, hay que cambiarlos en los dos sitios: la
  base de datos es la que manda y el esquema solo da un mensaje mejor.
- Zod se podrá reutilizar más adelante para validar respuestas de APIs
  externas y, si conviene, también las variables de entorno.
