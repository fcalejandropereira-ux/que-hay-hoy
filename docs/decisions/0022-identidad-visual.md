# 0022 — La identidad visual sale del logo, medida, no interpretada

**Fecha:** 2026-09-15 · **Estado:** aceptada, ampliada por [0027](0027-rediseno-la-cartelera.md) · **Fase:** transversal

## Contexto

Hasta ahora la aplicación llevaba el tema que trae shadcn/ui de fábrica: grises
neutros, blanco puro, sin una sola decisión de marca. Era lo correcto mientras
el producto se estaba construyendo —discutir colores antes de que existiera
SOLO HOY habría sido perder el tiempo— pero deja un problema real de cara al
lanzamiento: **una plataforma que le pide a un negocio que confíe su
escaparate no puede parecer un panel de administración sin terminar.**

El cliente entregó un logo: una mancha ámbar con el nombre en negro y tres
chispas rojas y naranjas saliendo por la esquina. Es la única pieza de
identidad que existe.

Se revisó también la guía `crear-web-como-servicio`, que el cliente señaló
como referencia. De ella se toma lo que aplica —elegir **un** arquetipo y
comprometerse, **un** gesto de marca y no diez, rotar la tipografía en vez de
repetir la de moda, prohibir la mezcla de arquetipos— y se descarta lo que
no: esa guía construye sitios estáticos de HTML y JavaScript a pelo, con GSAP,
Lenis y Three.js. Nada de eso entra aquí. La regla del proyecto sigue en pie:
ninguna tecnología nueva sin un problema presente que la justifique.

## Decisión

### 1. La paleta se midió sobre los píxeles del logo

No se eligieron colores «que peguen» con el logo: se contaron. Un recuento por
tono sobre la imagen, descartando lo transparente, dio esto:

| Color  | Hex       | Peso en el logo | Papel en la web                    |
| ------ | --------- | --------------- | ---------------------------------- |
| Ámbar  | `#fbae01` | 70 %            | acción, marca, lo que se destaca   |
| Tinta  | `#0d0c0a` | 22 %            | texto y superficies oscuras        |
| Chispa | `#f82940` | 3,4 %           | **solo** lo que se acaba hoy       |
| Brasa  | `#ed5d01` | 2,1 %           | acento secundario, iconos, énfasis |

Las proporciones de la web imitan las del logo. Por eso se parecen sin que
haya que poner el logo en todas partes.

De ahí se deriva la familia de superficies —papel `#fdfaf3`, arena `#f3ebda`,
tarjetas en blanco— que es la que la guía llama _cream / paper_. Es la única
familia que admite un ámbar de ese peso sin que el conjunto se vuelva un
semáforo.

### 2. Tinta sobre ámbar, nunca blanco

`--primary-foreground` es tinta. **No es una preferencia estética:** blanco
sobre `#fbae01` da 1,9:1 de contraste y no se lee; con tinta sube a 11:1.

La chispa roja tiene el mismo problema al revés: `#f82940` sobre papel da
3,9:1, que vale para una mancha de color pero no para leer. `--destructive` es
esa misma chispa oscurecida hasta 5,6:1.

### 3. Un solo arquetipo, un solo gesto

El arquetipo es **editorial sobre papel**, adaptado: la topología que ya tenía
el producto (cabecera pegajosa, portada con buscador, rejilla de tarjetas,
banda de categorías, pie) con la paleta de la marca encima.

El gesto de marca es **la chispa**: las tres rayas del logo, dibujadas en SVG,
que marcan lo que está pasando ahora. Late —y es **lo único que se mueve en
toda la web**— porque es lo único que tiene prisa de verdad. Lo apoyan cuatro
cosas más, y ni una sexta: el sol de la portada, el grano del papel, la banda
de categorías que desfila y la tarjeta que se levanta al pasar por encima.

Se descartaron a propósito el cursor a medida, la paleta de comandos `Cmd+K`,
el desplazamiento suave y cualquier escena 3D. Todos aparecen en la guía de
referencia; todos exigen JavaScript y librerías nuevas, y ninguno mejora en
nada a alguien que abre esto en un móvil barato buscando dónde desayunar.

### 4. Dos tipografías, y una ya estaba

Los titulares llevan **Nunito**, la geométrica redonda más cercana a las
letras del logo. El cuerpo se queda en **Geist**, más neutra en párrafo largo.
Las dos entran por `next/font/google`, que ya venía con Next.js.

Al conectarla se descubrió que **Geist se descargaba y no se aplicaba**:
`globals.css` declaraba `--font-sans: var(--font-sans)`, una referencia a sí
misma, y ganaba la pila del sistema. Dos archivos de fuente por petición, para
nada. Arreglado.

### 5. Todo pasa por los tokens

Ni un color literal en un componente. La marca vive en cuatro variables de
`globals.css` y de ahí salen los tokens de shadcn/ui que ya leían todos los
componentes. Eso repinta de una vez el sitio público, el panel del negocio y
la administración, y hace que cambiar la marca mañana sea cambiar cuatro
líneas.

Las semillas se exponen además como utilidades (`text-marca-brasa`,
`bg-marca-ambar`) para lo decorativo, que es donde el token semántico mentiría.

### 6. El logo, en el sitio y con medida

Está en la cabecera (pequeño, con el nombre en texto de verdad al lado), en el
pie, grande en la portada, en las pantallas de acceso, en el 404 y en el
error, como favicon, como icono de iOS y en la tarjeta que se ve al compartir
un enlace. **No está** en las pantallas de trabajo del panel: ahí la cabecera
ya lo lleva y repetirlo restaría sitio al contenido.

Los archivos los genera `scripts/marca.mjs` con `sharp` —que ya venía con
Next.js— a partir del original del cliente, y están versionados. El script se
ejecuta a mano cuando cambie el logo; el despliegue no depende de él.

## Alternativas descartadas

- **Un tema oscuro.** El producto se usa de día, en la calle, buscando un sitio
  donde comer. El bloque `.dark` se ha dejado coherente por si algún día llega
  un interruptor, pero no se ha construido el interruptor.
- **Dejar el ámbar con texto blanco** porque «se ve más limpio». Se ve, hasta
  que alguien intenta leerlo.
- **Un degradado de marca en los botones.** Habría convertido el único color
  que significa «pulsa aquí» en decoración.
- **Fraunces** como tipografía de titulares, que es la que la guía de
  referencia pone primero. La propia guía avisa de que está gastada, y una
  serif italiana contradice un logo de trazo grueso y redondo.
- **Cargar la portada con una foto grande.** No hay fotografía propia y las
  que hay las suben los negocios. Una portada que depende de contenido que
  puede no existir el primer día es una portada rota el primer día. El
  resplandor ámbar es CSS: pesa cero y siempre está.

## Consecuencias

- Cambiar la marca entera es editar las semillas de `globals.css`.
- Toda pantalla nueva sale ya vestida, sin tener que acordarse de nada.
- `Badge` gana dos variantes con significado: `marca` (ámbar, lo que la
  plataforma destaca) y `hoy` (la chispa, **reservada** a lo que termina hoy).
  Si `hoy` se empezara a usar para otra cosa, dejaría de significar eso.
- Al pasar la web por un móvil de 360 px apareció un desbordamiento horizontal
  que **ya existía**: la tarjeta de negocio, sin `min-w-0`, obligaba a la
  rejilla a ensancharse hasta que cupiera la dirección entera, y empujaba el
  documento a 435 px. Corregido y comprobado: las nueve pantallas públicas
  miden ahora exactamente el ancho de la pantalla.
- **La portada de un negocio la sube el negocio**, y eso ya funcionaba: el
  bucket `business-covers` y su política existen desde la Fase 2, y el
  formulario tiene el campo. Lo que faltaba era el dibujo del hueco vacío, que
  era un rectángulo gris. Ahora es el amanecer de la marca con las chispas en
  una esquina: un perfil a medio llenar tiene que parecer nuevo, no roto. Lo
  mismo con los huecos de logo y de foto de producto, que pasaron del gris
  neutro al ámbar apagado de la marca.
