# 0014 — Las horas se interpretan en la zona de la ciudad

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 3

## Contexto

Un negocio programa una publicación con un `<input type="datetime-local">`,
que devuelve una hora de pared sin zona: `"2026-09-20T10:00"`. Alguien tiene
que decidir qué instante es ese.

Interpretarlo con `new Date(value)` lo resuelve en la zona del **servidor**,
que en producción es UTC. Un negocio de San Miguel que escribe las 10:00 vería
su publicación activarse a las 04:00 de la mañana. El error no se nota en
local, donde el servidor está en la misma zona que quien escribe; aparece solo
al desplegar.

## Decisión

Las horas se interpretan siempre en la zona de la ciudad, no en la del
servidor ni en la del navegador. La conversión vive en `src/lib/datetime.ts`.

El Salvador **no aplica horario de verano**, así que el desfase es constante
(-6 h) y la conversión es aritmética, sin librería de fechas:

```ts
const asUtc = Date.UTC(year, month - 1, day, hour, minute);
return new Date(asUtc - OFFSET_MS).toISOString();
```

El desfase vive en `src/config/site.ts`, junto al resto de datos de la ciudad.

Para mostrar, se usa `Intl.DateTimeFormat` con `timeZone`, que sí conoce las
reglas de cada zona.

## Alternativas consideradas

- **Enviar el desfase del navegador en un campo oculto**: respeta la zona de
  quien escribe, pero un dueño de vacaciones en otro país programaría sus
  publicaciones en la zona equivocada. Para un producto de una sola ciudad, la
  zona de la ciudad es la respuesta correcta.
- **Una librería de fechas con zonas horarias**: resuelve el caso general, pero
  es una dependencia considerable para un desfase que aquí es constante.
- **Guardar horas sin zona (`timestamp`)**: empuja el problema a cada consulta
  y hace imposible comparar con `now()` sin ambigüedad.

## Consecuencias

- Lo que el negocio escribe es lo que ocurre, y ocurre igual en local que en
  producción.
- El valor por defecto del formulario se calcula en el servidor y se pasa como
  prop: si lo calculara el componente de cliente, el HTML del servidor y el del
  navegador podrían diferir.
- La Fase 5 (SOLO HOY) depende de esto: "hoy" es un rango de horas en la zona
  de la ciudad, no en UTC.
- Al expandirse a otros países (Fase 12) habrá que sustituir el desfase fijo
  por un cálculo real por zona. El único archivo afectado será
  `src/lib/datetime.ts`, y el aviso está escrito en `site.ts`.
