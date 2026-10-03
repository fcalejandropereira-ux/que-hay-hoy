# 0031 — La portada es un cartel: el logo en vectores, pegado y vivo

**Fecha:** 2026-10-03 · **Estado:** aceptada · **Fase:** transversal · **Amplía:** [0022](0022-identidad-visual.md) y [0027](0027-rediseno-la-cartelera.md)

## Contexto

El dueño pidió rehacer la cabecera de Inicio con tres condiciones: que el
logo se vea con la mejor calidad posible, que quien entre se quede mirando
—en el móvil y en el ordenador— y que no parezca una web hecha con
inteligencia artificial. Simple, bonita y útil.

La cabecera anterior tenía justo los tics de esas webs: un resplandor de
degradados difuminados, el titular a la izquierda y la imagen a la derecha,
y una tarjeta flotante con tres cifras. Además:

- **El logo era un WebP de 800 px** sacado de un PNG con ruido de
  exportación. A tamaño grande en una pantalla densa se notaba el borde.
- **La tarjeta «Ahora mismo» enseñaba ceros.** De madrugada decía «0
  abiertos · 0 solo hoy», y el atajo «Abierto ahora 0» lo repetía. Un cero en
  la portada solo dice que no hay nada.
- **En el móvil el logo no aparecía**, y el titular repetía con letras lo que
  dice el logo: «¿Qué hay hoy…».
- **La portada se podía arrastrar de lado en el móvil.** El texto para
  lectores de pantalla de las tarjetas de negocio es absoluto y se salía del
  riel: el documento medía 465 px en una pantalla de 390, y el navegador lo
  encogía para que cupiera.

## Decisión

### 1. El logo, en vectores

`components/brand/logo-trazos.ts` guarda el logo trazado capa por capa a
partir del original del cliente: la mancha (una curva cerrada suavizada, sin
el dentado del PNG), las letras (potrace sobre el original ampliado; la
diferencia con el PNG es de 4 sobre 255 de media, toda en el borde) y las
chispas como cápsulas exactas. Pesa 15 KB, se ve nítido a cualquier tamaño y
cada pieza se puede animar por separado. La versión con colores es
`public/marca/logo.svg`, y es la que usa ahora el componente `Logo` en todas
partes: cabecera, pie, pantallas de acceso, 404 y el cartel impreso.

La herramienta de trazado se usó una vez, fuera del proyecto: no entra
ninguna dependencia. El WebP se sigue generando, para lo que no entiende SVG
(un correo) y para no romper enlaces que ya apunten a él.

### 2. Un cartel que se lee como una frase

El logo va pegado como una **pegatina** —troquel blanco y la sombra dura de
la etiqueta— y al lado, en grande, la ciudad: se lee «¿Qué hay hoy? … en San
Miguel». El `h1` dice la frase entera para los lectores de pantalla y los
buscadores; lo visible es la composición. Detrás de la pegatina sale un **sol
de rayos**, el de los carteles de feria, que son además las chispas del logo
llevadas al fondo. En el móvil, pegatina y ciudad comparten la primera fila y
el buscador queda a la vista sin bajar.

El buscador y los atajos toman el mismo lenguaje: borde de tinta y sombra
dura, que se hunde al escribir o se levanta al pasar el puntero.

### 3. Se mueve una vez, al llegar, y luego casi nada

La pegatina cae desde más cerca y se pega, las chispas salen de la mancha y
el rotulador subraya la ciudad. Después solo laten las chispas cada pocos
segundos —el gesto que ya significaba «está pasando ahora»— y los rayos giran
tan despacio que no se ve que giran. Con ratón, la pegatina se inclina hacia
el puntero.

**Pulsar el logo responde a su pregunta:** las chispas saltan y la página baja
a lo de hoy («Solo hoy» si lo hay; si no, «Hoy en San Miguel»).

Todo es CSS más un componente de cliente de unas decenas de líneas
(`pegatina-viva.tsx`); el dibujo se pinta en el servidor. Con
`prefers-reduced-motion` no se mueve nada y la pegatina está en su sitio
desde el primer fotograma.

### 4. De noche, la cabecera se enciende

De seis de la tarde a cinco de la mañana, hora de la ciudad, la cabecera es
una sección `dark`: el logo brilla como un rótulo y el buscador lleva la
sombra en ámbar. No es un tema oscuro: es la cabecera diciendo qué hora es en
San Miguel. En desarrollo, `?franja=dia` o `?franja=noche` enseña la otra
mitad; en producción se ignora.

### 5. Sin ceros

La tarjeta de cifras sale. Los atajos llevan su número solo cuando no es
cero: «Abierto ahora» sigue llevando a los negocios, pero sin anunciar que no
hay ninguno.

## Alternativas descartadas

- **Servir un PNG o WebP más grande.** Arrastra el ruido del original y no
  deja animar las chispas por separado.
- **Redibujar el logo con Nunito.** Las letras del logo no son Nunito; se
  habría notado la diferencia en la Q y la y.
- **Un texto que rota («Hoy hay… pupusas, café, ferretería»).** Es el tic más
  reconocible de las webs de plantilla.
- **Mantener el resplandor de degradados.** Es el fondo por defecto de esas
  mismas webs; los rayos son de aquí y no pesan nada.
- **Librerías de animación.** Nada de lo que se mueve las necesita.

## Consecuencias

- El ADR 0022 decía que la chispa que late era lo único que se movía en la
  web. Sigue siéndolo fuera de la portada; en la cabecera de Inicio se suman
  la llegada de la pegatina y el giro lento de los rayos.
- Si cambia el logo, hay que volver a trazarlo (el WebP lo sigue generando
  `scripts/marca.mjs`).
- Al revisar la portada a 768 px salió que la cabecera del sitio no cabía:
  empujaba el documento a 795 px y «Solo hoy» se partía en dos renglones.
  Entre 768 y 1023 px el nombre escrito junto al logo queda solo para los
  lectores de pantalla (el logo ya lo dice) y los enlaces no se parten.
