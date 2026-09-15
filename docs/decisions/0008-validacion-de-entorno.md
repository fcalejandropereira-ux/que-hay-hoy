# 0008 — Validar el entorno sin añadir dependencias

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 0

> Actualización (Fase 1): Zod ya forma parte del proyecto para validar
> formularios, ver [0010](0010-validacion-con-zod.md). Aun así la validación
> del entorno sigue sin dependencias: son cuatro comprobaciones que deben
> ejecutarse al importar el módulo, incluido el proxy, y no ganan nada con un
> esquema.

## Contexto

Si falta `NEXT_PUBLIC_SUPABASE_URL`, el error que ve quien desarrolla llega
tarde y es confuso: una petición fallida contra una URL indefinida. Conviene
fallar pronto y con un mensaje claro.

## Decisión

`src/lib/env.ts` lee las variables con referencias estáticas a `process.env`,
comprueba que las obligatorias existen y lanza un error explicando qué falta y
qué hacer. Sin librerías externas.

Cuando el proyecto necesite validación de formularios (Fase 1), se añadirá una
librería de esquemas y entonces se reevaluará si conviene usarla también aquí.

## Alternativas consideradas

- **Zod o `@t3-oss/env-nextjs`**: mejores mensajes y validación más rica, pero
  hoy el proyecto no valida nada más. Es una dependencia sin un problema
  presente que la justifique.
- **Leer `process.env` directamente en cada archivo**: sin validación, sin
  mensajes claros, y con el riesgo del acceso dinámico, que Next.js no
  sustituye en el build del cliente.

## Consecuencias

- La aplicación no arranca con configuración incompleta.
- `env.ts` solo contiene variables `NEXT_PUBLIC_*`: es seguro importarlo desde
  cualquier sitio. Los secretos, cuando existan, irán en un módulo aparte
  marcado como server-only.
- Las referencias a `process.env` deben seguir siendo estáticas: Next.js
  sustituye el valor en tiempo de build y el acceso dinámico no funcionaría en
  el navegador.
