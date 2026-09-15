# 0007 — Estructura por features, no por tipo de archivo

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 0

## Contexto

El proyecto crecerá durante doce fases. La organización de carpetas decide si
añadir una capacidad significa tocar cinco carpetas distintas o una sola.

## Decisión

El código de dominio vive en `src/features/<dominio>/`, con sus consultas,
acciones, esquemas, tipos y componentes juntos. `src/components/` queda para
UI genuinamente compartida y `src/lib/` para infraestructura.

Regla de dependencias: `app` hacia `features`, y `features` hacia `components`
y `lib`. Nunca al revés. Un feature no importa de otro salvo a través de su
`index.ts`.

## Alternativas consideradas

- **Por tipo de archivo** (`components/`, `hooks/`, `services/`): funciona en
  proyectos pequeños; en cuanto hay veinte pantallas, cada cambio obliga a
  saltar entre carpetas y nadie sabe qué se puede borrar.
- **Todo dentro de `app/`, junto a las rutas**: acerca el código a la pantalla,
  pero ata la lógica de negocio a una URL. Un mismo dominio (negocios) aparece
  en el área pública, en el dashboard del negocio y en el de admin.

## Consecuencias

- Una fase toca uno o dos features: el trabajo queda acotado y es revisable.
- Es evidente dónde poner algo nuevo, y por tanto dónde buscarlo.
- Riesgo a vigilar: features que se importan entre sí en cadena. El `index.ts`
  como única puerta de entrada mantiene visible ese acoplamiento.
