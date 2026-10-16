# 0039 — La mecha del día: la hoja de hoy arde hasta medianoche

**Fecha:** 2026-10-15 · **Estado:** aceptada · **Fase:** prelanzamiento · **Amplía:** [0037](0037-la-hoja-de-hoy.md)

## Contexto

El dueño pidió que la hoja del almanaque de la portada dejara de parecer un
calendario cualquiera: algo llamativo y original, con movimiento. La hoja
del ADR 0037 tenía un solo gesto —la de ayer se arranca la primera vez del
día— y el resto del tiempo era una tarjeta quieta con una fecha.

La casa ya tenía la idea; faltaba enseñarla. El lema del pie es «Lo que hay
hoy en San Miguel, **antes de que se acabe**», y la chispa del logo es, en
toda la web, «se acaba hoy» (ADR 0022 y 0030): el único movimiento que se
repite.

## Decisión

### 1. La perforación es una mecha

La línea de puntos por donde se arranca la hoja pasa a ser **la mecha del
día**, de medianoche a medianoche (`components/brand/mecha.tsx`):

- **Por delante de la chispa**, la mecha: un cordón de tinta trenzado. Es lo
  que queda de hoy.
- **Por detrás**, la perforación chamuscada, con el papel tostado: lo que ya
  pasó. Al revés que una barra de progreso —lo oscuro es lo que queda—, para
  que no se lea como una.
- **La chispa** del logo arde en la hora de ahora: una ascua que respira, los
  tres rayos del logo chisporroteando cada uno a su ritmo y tres pavesas con
  caminos escritos (la hoja se ve igual cada vez).
- Debajo, en palabras: «Quedan **5 h 20 min** de hoy».
- Lo que pasa hoy con hora sale como **nudos ámbar** en la mecha. Cuando la
  chispa los cruza se vuelven un aro de ceniza; lo calcula el CSS con la
  misma variable que mueve la chispa (`--hecho`), así que también ocurre al
  recorrer el día al abrir la portada.

A medianoche la mecha llega al final, y la mañana siguiente la hoja se
arranca por ahí: el gesto del ADR 0037 tiene ahora una causa. La hoja de
ayer, la que se arranca, lleva la mecha consumida y «Se acabó el día».

### 2. Al abrir la portada, la chispa recorre lo que va de día

En 1,3 s y frenando al llegar, con un fogonazo al prender en la hora de
ahora. Si además se arranca la hoja de ayer, espera a que se haya ido. Se
anima con `@property` (`--hecho`); sin él, la mecha aparece ya en su sitio.

### 3. El almanaque cuelga de un clavo y se balancea

El cartón tiene un agujero con la cabeza del clavo. Al arrancar la hoja de
ayer, el almanaque se balancea en el clavo y se para. La portada ya contaba
la cabecera como la pared donde cuelga la hoja (ADR 0031).

### 4. La esquina doblada enseña mañana

La esquina de abajo de la hoja de hoy está doblada y asoma el número de
mañana —«Mañana, otra cosa», como dice «Solo hoy»—. Si la hoja es un enlace,
con el ratón encima se levanta y la esquina se dobla más. La sombra del taco
la lleva la hoja de mañana, porque la de hoy, recortada, no puede.

### 5. Lo que no cambia

- La hoja sigue siendo papel y no cambia de noche.
- La versión pequeña de la cabecera de «Solo hoy» no lleva mecha, ni clavo,
  ni esquina: allí la agenda ya tiene su «línea de ahora».
- Con `prefers-reduced-motion` no hay hoja de ayer, ni balanceo, ni
  recorrido, ni chisporroteo: la chispa se queda quieta, encendida, en la
  hora de ahora.

## Alternativas descartadas

- **Un reloj de cuenta atrás o una barra de progreso del día.** Es lo
  genérico que se quería evitar, y una barra se lee como «cargando».
- **Números de tipo «flip» (marcador de aeropuerto).** Llamativo pero de
  cualquiera, y no dice nada de la casa.
- **Hilo ámbar en la mecha.** Negro y ámbar a partes iguales parecía cinta
  de «peligro»; el color se queda solo para la chispa.
- **Arrancar la hoja con el dedo.** Divertido, pero en la portada el gesto de
  arrastrar compite con el scroll, y la hoja es un enlace a «Solo hoy».

## Consecuencias

- La portada tiene movimiento continuo en la hoja (la chispa y sus
  pavesas). Son transformaciones y opacidad, que el navegador hace sin
  repintar la página; queda pendiente verlo en un Android de gama baja, como
  el resto del rediseño.
- La hoja es algo más alta en el móvil (la línea de «Quedan…»).
