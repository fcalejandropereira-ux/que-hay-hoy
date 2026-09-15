# 0009 — shadcn/ui sobre la base de Radix

**Fecha:** 2026-09-15 · **Estado:** aceptada · **Fase:** 0

## Contexto

El CLI de shadcn ofrece varias bases de componentes (Radix, Base UI, React
Aria) y varios presets visuales. La elección afecta a todos los componentes que
se añadan de aquí en adelante.

## Decisión

Base **Radix** con el preset **Nova** (iconos Lucide, tipografía Geist) y
tokens de diseño como variables CSS en `src/app/globals.css`.

Los componentes se copian al repositorio en `src/components/ui/`: son código
nuestro, editable, no una dependencia opaca.

## Alternativas consideradas

- **Base UI**: es la dirección nueva del ecosistema, pero tiene menos recorrido
  y menos ejemplos en producción. Para un proyecto largo preferimos la base con
  más rodaje y más respuestas disponibles.
- **Una librería de componentes cerrada (MUI, Mantine)**: más rápida al
  principio, más difícil de personalizar después, y el aspecto del producto es
  parte de su valor.
- **Componentes propios desde cero**: coste alto y accesibilidad difícil de
  acertar en menús, diálogos y comboboxes.

## Consecuencias

- Accesibilidad razonable de serie en menús, diálogos y formularios.
- Cualquier componente puede modificarse sin esperar a un mantenedor externo.
- A cambio, las actualizaciones no son automáticas: si shadcn mejora un
  componente, hay que traer el cambio a mano.
- Regla de estilo: en los componentes nunca se usan colores literales, solo
  tokens (`bg-background`, `text-muted-foreground`), para que el tema oscuro y
  un futuro rebranding sean un cambio de una sola capa.
