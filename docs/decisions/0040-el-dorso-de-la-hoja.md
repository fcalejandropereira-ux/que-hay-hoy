# 0040 — El dorso de la hoja: revisión general de noviembre

**Fecha:** 2026-11-13 · **Estado:** aceptada (el dueño la vio y la aprobó el 2026-11-13; publicada ese día) · **Fase:** prelanzamiento · **Amplía:** [0037](0037-la-hoja-de-hoy.md) y [0039](0039-la-mecha-del-dia.md)

## Contexto

El dueño pidió una revisión de toda la web antes de anunciarla: corregir lo
que estuviera mal, mejorar las funciones que lo necesitaran y añadir algún
elemento creativo, **sin cambiar el concepto** —la hoja del almanaque, la
mecha, los boletos—. Autorizó usar la biblioteca de MotionSites para alguna
función útil.

La revisión se hizo mirando la web, no solo leyéndola: cada pantalla pública
a 320, 360, 390, 412, 768, 1024, 1280 y 1440 px, con los negocios de muestra
y con los datos reales de hoy (un negocio, ninguna publicación), midiendo si
la página se desborda de lado y recogiendo los errores de la consola.

## Decisión

### 1. Lo que estaba roto

- **El año se salía de la hoja pequeña de «Solo hoy».** En el móvil el
  cartón mide 7,5 rem y «Noviembre 2026» no cabe: el año quedaba fuera,
  encima de la pared. Pasa con los meses largos, así que en octubre no se
  vio. Ahí va el mes solo, centrado.
- **El titular de una categoría desbordaba la página** en los móviles de
  320 y 360 px —los Android baratos—: «Entretenimiento», «Restaurantes»,
  «Servicios profesionales» y «Supermercados y abarrotes». El tamaño sigue
  ahora al ancho de la pantalla y una palabra que no quepa se parte.
- **La pestaña del perfil se quedaba en «Información»** al volver arriba.
- **En una tableta**, cuatro tarjetas de «Pasando hoy» en 768 px se
  montaban el aviso y la etiqueta, y tres boletos de «Mañana» no dejaban
  sitio ni para el nombre del negocio. Tres y dos por fila hasta 1024 px; y
  en cualquier ancho, si el aviso y la etiqueta no caben en una línea, la
  etiqueta baja.
- **`/para-negocios` en una tableta** partía el titular en cinco líneas.
- **Dependencias**: `npm audit fix` (zod 4.6.7, undici y las herramientas de
  shadcn). Quedan avisos moderados en herramientas de desarrollo, sin
  arreglo que no rompa.

### 2. La portada, más corta y sin puertas vacías

- **«También en la ciudad» es una fila que se desliza en el móvil**, como
  las promociones. Seis tarjetas apiladas eran 3.400 px: la portada pasa de
  7.700 a 5.700 px.
- **«Explora» solo enseña categorías con negocios** (también las
  sugerencias del buscador). Era la tarea pendiente «esconder categorías
  vacías» del prelanzamiento: con un negocio publicado, diecisiete de
  dieciocho fichas llevaban a una pantalla en blanco. `/categorias` las
  sigue listando todas, las vacías al final.

### 3. Al dorso de la hoja

Un almanaque de taco trae algo por detrás de cada hoja. La portada termina
ahora con **el dorso de la de hoy** (`components/brand/dorso-de-la-hoja.tsx`):

- **El refrán del día**, de una lista de 42 de los de mostrador —del tiempo,
  de la mesa y del negocio—; ninguno se repite en un mes.
- **La luna de esta noche**, con su fase dibujada. No es la media de 29,53
  días, que se desvía medio día: se calcula dónde están el Sol y la Luna
  (series cortas del _Astronomical Almanac_). Comprobado contra ocho
  eclipses entre 2000 y 2026: menos de 0,2° de error.
- **Las dos fechas señaladas que vienen**: las de El Salvador que mueven la
  calle (Día de la Madre el 10 de mayo, del Padre el 17 de junio…), la
  Semana Santa, la Virgen de la Paz y el **Carnaval de San Miguel**, el
  último sábado de noviembre.

Todo sale de la fecha (`lib/almanaque.ts`): ni servicio externo, ni dato que
mantener, ni JavaScript en el navegador. Y tiene un trabajo: **cambia cada
día aunque ningún negocio haya publicado**, que es justo el estado de la web
el día del lanzamiento. El borde de arriba es la perforación por donde se
arrancó la hoja.

### 4. Lo que se comparte

- **El cartel de una publicación sin foto**
  (`negocios/[slug]/[id]/cartel`). La vista previa de WhatsApp enseñaba el
  logo del negocio, que no dice ni qué es ni cuándo. Ahora es un boleto como
  los de «Solo hoy», con el día y la hora en el talón, el título y la
  etiqueta de la oferta. Dice solo cosas absolutas («Sábado, 14 nov», «Cada
  martes»): WhatsApp guarda la vista previa días. Lo dibuja `ImageResponse`,
  que ya viene con Next: **ni una dependencia**. Lo único nuevo en el
  repositorio son dos archivos de Nunito (`assets/fonts`, 39 kB cada uno,
  licencia OFL), porque no admite letras variables ni `woff2`.
- **«Compartir la agenda»**, al final de «Solo hoy»: el mensaje lleva lo de
  hoy línea a línea, con su hora (`hojaParaCompartir`). Es también el
  resumen diario para el canal de WhatsApp de la casa, sin escribirlo a mano.
- **«También hoy»** debajo de cada publicación —y de la que ya terminó—:
  quien llega por un enlace no conoce la web, y la visita no debe acabarse
  en una sola cosa.
- **La ficha de un evento para los buscadores** (JSON-LD `Event`), como la
  del negocio: día, hora y lugar.

### 5. `/para-negocios`, que se toca

- **«Así sale lo tuyo» lleva el nombre que escriba el dueño.** Antes era un
  ejemplo quieto con «Tu negocio». No se guarda ni se envía nada.
- **«¿Cuándo se paga solo Pro?»**: una barra para lo que deja un cliente y
  la respuesta al instante («con 2 clientes al mes»). La forma —controles a
  un lado, el resultado destacado al otro— sale de la calculadora de precios
  de MotionSites. De su contenido no se tomó nada: comparaba con precios de
  «una agencia» y «un autónomo», que aquí habría que inventarse. La cuenta
  es una división con `PRO_MONTHLY_PRICE` y dice que es una cuenta, no una
  promesa de ventas.

### 6. Lo que no cambia

La hoja, la mecha, el clavo, la esquina doblada, los boletos, la barra de
abajo y la navegación del ADR 0038. Ninguna tabla, ninguna migración,
ninguna política.

## Alternativas descartadas

- **Darle la vuelta a la hoja con un gesto** para ver el dorso. Es lo
  primero que se ocurre, pero esconde detrás de un gesto que nadie descubre
  lo que se quiere enseñar, y obliga a rehacer la pieza que el dueño ya
  aprobó. El dorso va a la vista, al final.
- **Guardar favoritos** sin cuenta. Lo que se guarda aquí es una cita, y
  eso ya lo hace «A mi calendario».
- **Una cinta que pasa sola** con lo de hoy. Es de lo que el ADR 0037 dijo
  que no.
- **Quitar el interletraje a las letras del cartel.** El motor que dibuja la
  imagen mide las palabras sin interletraje y las pinta con él, así que
  detrás de «Trova» o «Ya» el espacio sale algo más ancho. Arreglarlo era
  modificar los archivos de la letra; se deja.
- **Subir Next de 16.4.2 a 16.4.6.** No trae avisos de seguridad; se queda
  para una publicación propia.

## Consecuencias

- La página de una publicación hace dos consultas más (la agenda del día).
  A cambio, la publicación y el negocio se leen una vez por visita y no dos
  (`cache`).
- `next.config.ts` nombra los archivos que el cartel lee del disco
  (`outputFileTracingIncludes`). Si faltaran en el despliegue, el cartel
  sale con la letra de fábrica; y si fallara al dibujar, redirige a la
  imagen de la marca.
- **Por comprobar al publicar**, porque no se puede en local: compartir por
  WhatsApp una publicación sin foto y ver el cartel; y pasar una de evento
  por la prueba de resultados enriquecidos de Google.
- Sigue pendiente la prueba en un Android de gama baja (ADR 0037).
