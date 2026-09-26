# 0027 — La cartelera de la ciudad: rediseño para el móvil que se usa en la calle

**Fecha:** 2026-09-25 · **Estado:** aceptada · **Fase:** transversal · **Amplía:** [0022](0022-identidad-visual.md)

## Contexto

La identidad del ADR 0022 —colores medidos del logo, tinta sobre ámbar, la
chispa solo para «termina hoy»— funcionaba. Lo que no funcionaba era la forma:

- **En el ordenador**, todo vivía en una columna de 768 px en el centro de la
  pantalla. Una sola publicación ocupaba el ancho de un móvil y el resto eran
  márgenes.
- **En el móvil**, la navegación estaba en la cabecera y no cabía: en 360 px,
  «Categorías» se escondía y había que adivinar que existía.
- **Los controles medían 32 px de alto**, los de fábrica de shadcn. Para un
  dedo, 44 es lo mínimo razonable.
- **Los cuadros de texto y los desplegables usaban letra de 14 px.** En un
  iPhone, cualquier campo de menos de 16 px hace zoom al tocarlo: en cada
  formulario del panel la pantalla se descolocaba.
- **La banda de categorías desfilaba sola.** Era vistosa, pero para elegir
  una había que perseguirla con el dedo.
- **Lo que decía cada publicación era cuándo se publicó**, no hasta cuándo
  dura, que es lo que decide si merece la pena salir de casa.

El dueño pidió un rediseño completo. Esto es lo que se decidió.

## Decisión

### 1. El arquetipo: la cartelera de la ciudad

Sigue siendo papel y tinta, pero ordenado como lo mira alguien en la calle con
el teléfono en la mano: **qué buscar, qué está abierto, qué se acaba hoy**, en
ese orden. En el ordenador, las mismas piezas en rejilla, con el ancho de la
pantalla aprovechado (`max-w-6xl`).

### 2. Una barra de navegación abajo en el móvil

Cinco secciones —Inicio, Hoy, Buscar, Negocios, Cuenta— donde llega el
pulgar, con la activa en la pastilla ámbar de la marca. En el ordenador la
navegación vuelve a la cabecera. La lógica de «en qué sección estoy» es una
sola (`components/layout/nav-items.ts`) para que las dos digan lo mismo.

En el perfil de un negocio la barra se va y deja sitio a otra con **WhatsApp,
Llamar, Cómo llegar y Compartir**: contactar tiene que estar a un toque desde
cualquier punto del perfil, no al final de un scroll. Se resuelve con CSS
(`body:has([data-barra-acciones])`), sin estado compartido entre componentes.

### 3. Secciones de noche con la clase `dark`

La franja de «Termina hoy», la cabecera de «Solo hoy», el pie y el panel de
acceso son **tinta**. No se pintan a mano: llevan la clase `dark`, que ya
redefinía todos los tokens para un tema oscuro que nunca se construyó. Todo lo
que va dentro —tarjetas, bordes, texto apagado, botones— cambia solo. Da ritmo
de papel y tinta sin un solo color literal en los componentes.

### 4. Los cinco gestos, con uno cambiado

Siguen siendo cinco: **el sol, el grano del papel, la etiqueta, la tarjeta que
se levanta y el latido de la chispa**. La marquesina que desfilaba sale y
entra **la etiqueta**: la pegatina de precio del comercio de toda la vida,
ámbar con borde de tinta y un poco torcida, y **solo** para una oferta (un
descuento, un precio rebajado, un 2x1). Verla ya dice «aquí hay algo más
barato» antes de leerla.

Las categorías pasan a una fila quieta que se desliza con el dedo en el móvil
y se reparte en líneas en el ordenador (el «riel», que no es un gesto: es
cómo se enseñan diez cosas en 360 px sin una columna infinita).

### 5. Tamaños para el dedo

Botones de 40 px (48 px las acciones principales), campos de 44 px, letra de
16 px en todo lo que se escribe en el móvil. Se cambió en los componentes de
`components/ui/` y en los cuatro estilos de campo repetidos por los
formularios, así que llega a todo el panel sin tocar pantalla por pantalla.

### 6. Un verde, y solo para «abierto»

Nuevo token `--abierto` (`#16794a`, 5,3:1 sobre papel). No es de la marca ni
pretende serlo: es el color que cualquiera lee como «se puede ir». Igual que
la chispa, significa una sola cosa. «Cierra pronto» no es rojo —eso es de
«termina hoy»— sino brasa, el naranja del logo.

### 7. Las publicaciones dicen hasta cuándo duran

«Termina en 2 h 14 min», con cuenta atrás viva, en lo que se acaba hoy;
«Hasta el 30 sept» en lo que tiene fecha; «Publicado hace 3 días» solo en lo
que no la tiene. El código de una promoción se copia con un toque, y cada
publicación se comparte con la hoja nativa del móvil (donde está WhatsApp).

### 8. El panel del negocio, como tablero

Arriba lo que un dueño viene a hacer —publicar algo, añadir un producto— y
los números de la semana; al lado, **«Completa tu perfil»**: ocho pasos que
dicen por qué importan («sin horario no sales en Abierto ahora») y llevan a
donde se arreglan.

## Lo que no se tocó

- La paleta, las tipografías y las reglas del ADR 0022.
- Ninguna librería nueva para el diseño: ni carrusel, ni animaciones, ni
  diálogos. Todo es CSS y componentes que ya estaban.
- `prefers-reduced-motion` sigue parando todo lo que se mueve.

## Consecuencias

- Una pantalla nueva sigue saliendo vestida sola si usa los tokens y los
  componentes de siempre. Para una sección oscura, `className="dark"`.
- `buttonVariants` fuera de `Button` va **siempre** dentro de `cn(...)`: a
  secas deja clases que se contradicen (dos bordes, dos tamaños) y gana la que
  no toca. Pasó en el perfil del negocio y se vio en la revisión.
- Dentro de una rejilla, lo que se desliza en horizontal necesita `min-w-0`
  en su contenedor: sin él, la fila de categorías ensanchó el buscador hasta
  3750 px en un móvil (medido).
