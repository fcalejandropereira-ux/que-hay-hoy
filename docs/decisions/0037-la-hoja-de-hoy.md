# 0037 — La hoja de hoy: la web como una aplicación del teléfono

**Fecha:** 2026-10-15 · **Estado:** aceptada (el dueño la vio en su teléfono y se publicó el mismo día), ampliada por [0039](0039-la-mecha-del-dia.md) · **Fase:** prelanzamiento · **Amplía:** [0022](0022-identidad-visual.md), [0027](0027-rediseno-la-cartelera.md) y [0031](0031-portada-el-cartel-de-hoy.md)

## Contexto

El dueño pidió rediseñar la web entera, en el móvil y en el ordenador, con
animaciones modernas y suaves, pensando sobre todo en cómo se ve en el
teléfono, y sin que pareciera una startup hecha con inteligencia artificial.
Se trabaja en local y, si convence, se publica; si no, la web se queda como
está.

Lo que había funcionaba (la cartelera del ADR 0027, la portada-cartel del
0031), pero se leía como una página de escritorio estrechada: títulos con una
barra ámbar delante, antetítulos en máquina de escribir —el adorno de todas
las plantillas—, tarjetas iguales para todo, una portada que era el logo y una
barra de abajo que era una fila de iconos.

Y un dato que manda sobre el diseño: **hoy en producción hay un negocio y
ninguna publicación**. Un diseño que solo luce lleno es un diseño roto el día
del lanzamiento.

## Decisión

### 1. Un concepto: la hoja de hoy

La cara de la web es **la hoja del almanaque**: el taco de calendario que los
negocios regalan en diciembre —la farmacia, la ferretería, la panadería—, con
el día en grande, una hoja por día. Es la respuesta más corta a la pregunta
del logo: hoy es jueves 15, son las ocho y veinte, y esto es lo que hay
(debajo de la perforación, contado en una frase). Cuando no hay nada, la hoja
lo dice tal cual —«La hoja de hoy está en blanco»— y la portada invita a los
negocios a escribirla.

**La primera vez que se abre la web cada día, la hoja de ayer se arranca y
cae**, y queda la de hoy. La cookie `qhh_hoja` guarda la fecha del último
arranque para que el servidor sepa si pintar la hoja de ayer encima: ni
parpadea ni se repite al volver a Inicio. Con «reducir movimiento» no se
pinta. Está en la política de privacidad.

La hoja es papel: no cambia de noche. De seis de la tarde a cinco de la mañana
la pared donde cuelga se apaga (ADR 0031) y ahora **la cabecera del sitio se
apaga con ella** (`data-noche-arriba`): antes una franja de papel cortaba la
pared oscura.

### 2. Una aplicación, no una página

- **La barra de abajo flota**: una pieza de tinta sobre el papel, con **la
  mancha del logo en el centro para «Hoy»** —la silueta de verdad, de
  `logo-trazos.ts`, con sus chispas—, porque «Solo hoy» es el producto. La
  pestaña activa lleva un filo ámbar que se desliza de una a otra; al bajar
  leyendo, la barra se aparta y vuelve al subir.
- **La cabecera es la de una aplicación**: el logo en las pantallas de primer
  nivel y una flecha de volver en las de detalle (vuelve de verdad si se llegó
  navegando; si se entró desde un enlace compartido, sube a la pantalla de
  arriba). El titular de cada pantalla se pliega en la cabecera al bajar.
- **Las pantallas con foto** —el perfil de un negocio y una publicación—
  ponen la foto a toda pantalla con dos botones redondos encima, y el
  contenido sube en una hoja de esquinas redondas. Al bajar, la cabecera se
  vuelve de papel con el nombre. El perfil tiene pestañas pegajosas (Hoy,
  Catálogo, Información) con un subrayado que se desliza, y la barra de abajo
  cambia por la de WhatsApp, llamar y cómo llegar.
- **Las pantallas entran y salen**: la nueva sube un poco y la vieja se
  desvanece; al entrar en algo llega desde la derecha y al volver, desde la
  izquierda; la pantalla de carga se va deprisa y el contenido sube en su
  sitio. Lo hace el navegador (View Transitions) y lo pide React con
  `<ViewTransition>`, que ya trae Next 16: **ni una librería**. La cabecera y
  la barra de abajo no se mueven.
- **Todo lo que se toca se hunde** un poco y vuelve con un rebote corto
  (`pulsable`).

### 3. Piezas que significan algo

- **El boleto**: lo que pasa a una hora se recorta como la entrada de un
  baile, con la hora en el talón. Si empieza en menos de una hora, el talón
  se enciende en brasa; si está pasando, en verde.
- **La línea de ahora** en «Solo hoy»: arriba lo que ya está en marcha, debajo
  lo que viene. Es la del calendario del teléfono.
- **La tarjeta a toda foto** para lo que pasa hoy; sin foto, un cartel del
  color de lo que es (ámbar para una oferta, tinta para un evento), nunca un
  hueco gris.
- **La lista de precios**: los productos sin foto, como la carta de una
  pupusería, con los puntos entre nombre y precio. La mayoría de negocios no
  sube una foto por producto, y un catálogo de huecos parecía una tienda a
  medio montar.
- **Las categorías** como los iconos de un teléfono: dos filas que se deslizan.
- **La etiqueta** de precio se queda, con el mismo significado.

### 4. Tipografía

**Nunito** para lo que se lee de lejos —titulares, el día, horas y precios— y
**Nunito Sans** para todo lo demás: hermanas, así que el texto y su titular
parecen de la misma mano. Sustituyen a Geist y Geist Mono, que eran la letra
por defecto de Next.js. Los antetítulos pasan a versalitas de la letra de leer.

### 5. Superficies y movimiento

- El fondo es papel de estraza claro (`#f7f2e8`) y las tarjetas, papel blanco
  encima: un escalón de luz que hace de sombra.
- Tres sombras y ni una más (tarjeta, flotante y la dura de la etiqueta) y dos
  curvas (`salida`, que frena al llegar, y `muelle`, para lo que se pulsa), como
  tokens de `globals.css`.
- Los botones y los campos son pastillas de 44 a 48 px.
- «Reducir movimiento» lo para todo; los cambios de pantalla quedan en un
  fundido de 120 ms.

### 6. El modo muestra, solo en desarrollo

Para diseñar y enseñar la web con contenido sin tocar la base de datos:
`?muestra=1` en cualquier dirección enciende trece negocios inventados (los de
los vídeos de lanzamiento) con publicaciones calculadas **respecto a ahora**,
para que a cualquier hora haya algo que empieza pronto, algo pasando y algo
más tarde. Las consultas públicas los añaden a lo suyo
(`lib/muestra/consultas.ts`); en producción `enMuestra()` siempre dice que no,
haya cookie o no. Las fotos son de Openverse con licencia que permite uso
comercial, con sus créditos en `public/muestra/CREDITOS.json`, y no se
versionan.

## Alternativas descartadas

- **Una librería de animación** (Framer Motion, GSAP). Lo que hace falta lo
  hacen las View Transitions del navegador y CSS, sin un kilobyte más en un
  Android barato.
- **Toda la web en modo oscuro de noche.** Encaja con la idea, pero obliga a
  revisar cada pantalla dos veces y cambia de golpe una web que la gente aún
  no conoce. La pared de la hoja y la cabecera ya dicen la hora.
- **La publicación como hoja modal** encima del listado (rutas interceptadas).
  Es más frágil con el botón de atrás y con los enlaces compartidos; una
  pantalla con foto y su transición dan la misma sensación.
- **Que la foto de la tarjeta se transforme en la de la publicación**
  (elemento compartido). Con páginas dinámicas que enseñan primero su pantalla
  de carga, las dos fotos nunca coinciden en el mismo instante y la animación
  no ocurriría.
- **Carruseles que pasan solos, textos que rotan, confeti, fondos de
  degradado.** Son los tics de las webs de plantilla.

## Consecuencias

- Cada `page.tsx` va dentro de `<Pantalla>` para entrar y salir; una pantalla
  de carga, dentro de `<Cargando>`.
- Una pantalla con foto arriba usa `CabeceraFlotante` y marca el final de la
  foto con `data-fin-portada`.
- El `h1` visible de una pantalla se pliega solo en la cabecera del móvil
  (`data-titulo` si el texto plegado debe ser otro).
- Un enlace que entra en algo lleva `transitionTypes={["avanza"]}`.
- `ReportarErrores` no avisa de las transiciones que el navegador cancela (al
  girar el teléfono o tocar otro enlace a media animación): no son fallos.
- Las barras flotantes reservan un hueco al final de cada pantalla
  (`SiteShell`).
- La pegatina de la portada (`pegatina*.tsx`) se borró; los trazos del logo
  siguen en `logo-trazos.ts` y ahora dibujan el botón «Hoy».
- Pendiente: probarlo en un Android de gama baja (el desenfoque de las barras
  y las transiciones son lo más caro).
- Para enseñarla a clientes con contenido hay una copia estática fuera del
  repositorio, sacada del modo muestra a las 11:30 de la mañana; no lleva el
  código de la aplicación, así que no se publica ni se versiona.
