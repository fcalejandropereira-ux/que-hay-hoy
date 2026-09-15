# 0001 — App Router y arquitectura server-first

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 0

## Contexto

Next.js ofrece dos routers y varios modelos de obtención de datos. La elección
condiciona cómo se leen los datos en todas las fases siguientes.

## Decisión

Usar el **App Router** con React Server Components:

- Las lecturas ocurren en el servidor por defecto.
- Las escrituras usan Server Actions.
- `"use client"` solo donde hay interactividad real.
- **No se construye una capa de API REST propia** para el CRUD: el cliente de
  Supabase en el servidor consulta PostgreSQL directamente.

## Alternativas consideradas

- **Pages Router**: más conocido, pero es la vía heredada y perderíamos
  streaming, layouts anidados y componentes de servidor.
- **API routes propias delante de Supabase**: una capa más que mantener, que
  duplicaría la lógica de permisos que ya vive en RLS y añadiría latencia.
- **Fetching en cliente (React Query)**: peor SEO y cascadas de red en un
  producto cuyo valor es el descubrimiento público e indexable.

## Consecuencias

- El contenido público (negocios, productos, promociones) se renderiza en el
  servidor y es indexable: importante para el descubrimiento local.
- Los secretos nunca necesitan llegar al navegador.
- A cambio, hay que tener disciplina con `"use client"`: cada componente de
  cliente aumenta el JavaScript enviado.
- Si algún día hiciera falta una app móvil nativa, necesitaría su propia capa
  de API. Supabase ya la ofrece (PostgREST), así que no quedamos bloqueados.
