# 0024 — Que el panel diga lo que hizo, y cueste menos rellenarlo

**Fecha:** 2026-09-17 · **Estado:** aceptada · **Fase:** 8

## Contexto

Al usar el panel por primera vez con un negocio real, el dueño reportó que
guardar no confirmaba nada: ni en el catálogo, ni en las publicaciones.

El mensaje **existía**. `FormAlert` se pintaba con `state.success` y decía
«Producto actualizado.». El problema era dónde:

| Formulario  | Alerta (línea) | Botón (línea) |
| ----------- | -------------: | ------------: |
| Publicación |             55 |           334 |
| Negocio     |             34 |           258 |
| Producto    |             44 |           194 |
| Perfil      |             46 |           116 |
| Horarios    |             38 |           116 |

El botón de guardar está al final. Al pulsarlo, la página no se mueve, así que
la confirmación aparecía cientos de píxeles por encima del borde superior de la
pantalla. Se enviaba, se guardaba, y desde el punto de vista de quien lo usaba
no pasaba nada.

Dos huecos más del mismo tipo:

- **Los errores de campo no producían ningún mensaje abajo.** Si el campo malo
  estaba arriba, el formulario simplemente no avanzaba y nadie decía por qué.
- **Crear y borrar no confirmaban nunca.** Esas acciones redirigen a la lista,
  y el formulario que devolvía el mensaje deja de existir al navegar.

Y un tercero, distinto: **subir una imagen era a ciegas.** Un
`<input type="file">` solo enseña el nombre del archivo. No hay forma de saber
si elegiste la foto correcta, ni —al volver a la pantalla— si la anterior llegó
a subirse.

## Decisión

### La confirmación baja hasta el botón

`FormFeedback` sustituye a `FormAlert` en los formularios largos del panel y se
coloca inmediatamente encima del botón de envío. Hace tres cosas:

1. Confirma donde está la vista de quien pulsó.
2. Resume los errores de campo («Hay 2 campos que revisar») en vez de dejar el
   formulario mudo.
3. Lleva el foco al primer campo inválido, lo que además hace que el navegador
   desplace la pantalla hasta él.

`FormAlert` **se queda** para los formularios de acceso y de moderación, que
son cortos: ahí arriba se ve.

### No se añade una librería de avisos flotantes

Un `toast` es la respuesta convencional y se descartó por dos razones. La
primera, que es una dependencia nueva para un problema de colocación. La
segunda, y más importante: **un toast se desvanece solo**. Que un negocio sepa
si su catálogo quedó guardado no puede depender de que estuviera mirando la
esquina correcta durante segundo y medio. `FormFeedback` se queda hasta el
siguiente envío.

### Lo que navega confirma por la URL

Crear y borrar redirigen, así que el mensaje viaja en la URL
(`?hecho=producto-creado`) y lo pinta la pantalla de destino.

**Viaja una clave, no el texto.** Si la página imprimiera lo que venga en el
parámetro, cualquiera podría mandar un enlace que enseñara el mensaje que
quisiera dentro del panel de un negocio, con la apariencia de venir de
nosotros. Una clave que no esté en la lista no pinta nada.

Y el mensaje describe **lo que pasó, no lo que se intentó**: las dos acciones
de borrado tenían una salida por falta de permiso que también redirigía, y
decir ahí «Publicación eliminada» habría sido mentir sobre algo que no ocurrió.
Esas salidas van sin mensaje.

### La imagen se ve antes de guardarse

`ImageField` enseña la imagen guardada y, al elegir un archivo, su vista previa
con el nombre y el peso. Valida tipo y tamaño en el momento.

**Esa validación es comodidad, no seguridad.** Corre en el navegador y
cualquiera puede saltársela. `uploadBusinessImage` vuelve a comprobar las dos
cosas en el servidor y es esa la que manda. La regla de no confiar en el
frontend para autorización se aplica igual aquí: lo de delante evita una espera
inútil, lo de detrás decide.

De paso se corrigió una fuga real en la vista previa que ya tenía el formulario
de perfil: `URL.createObjectURL` retiene el archivo hasta que se revoca a mano,
y no se revocaba nunca. Probar diez fotos dejaba diez retenidas.

### Los horarios se rellenan copiando un día

Rellenar la semana a mano eran **siete días por cuatro horas: treinta y cinco
campos** para decir «de ocho a nueve y los domingos cerrado». El dueño lo
describió como poco práctico y tenía razón.

Lo que ahorra el trabajo no es un campo mejor, es **copiar un día a los demás**:
la mayoría de los negocios abren casi igual toda la semana. Un botón por día
aplica su horario al resto, y luego se marcan como cerrados los que no abran.
Dos gestos en lugar de treinta y cinco.

Se quitaron además dos fuentes de ruido:

- El segundo turno estaba siempre visible, aunque solo lo necesita quien cierra
  a mediodía. Ahora se pide con «Cierro a mediodía».
- Un día marcado como cerrado seguía enseñando sus cuatro horas vacías. Ahora
  desaparecen: si está cerrado, no hay nada que rellenar.

Medido en la pantalla real: de **40 campos a 18** con el horario de ejemplo.

**El servidor no cambia.** Los nombres de los campos siguen siendo
`closed-N`, `opens-N-T` y `closes-N-T`, así que `saveBusinessHoursAction` no
se tocó. Esto es solo la interfaz, y por eso no hubo que revalidar nada del
lado de la autorización.

## Alternativas descartadas

- **Desplazar la página hasta arriba al guardar.** Arregla la confirmación y
  rompe todo lo demás: pierdes el sitio donde estabas editando.
- **Duplicar la alerta arriba y abajo.** Dos mensajes iguales en pantalla para
  un solo hecho.
- **Plantillas de horario** («de 9 a 18», «horario de comercio»). Suponen una
  jornada típica que no tiene por qué ser la de San Miguel, y no ahorran más
  que copiar un día que el propio negocio acaba de escribir.
- **Guardar el mensaje en una cookie en vez de la URL.** Más partes móviles
  para el mismo resultado, y una cookie que hay que acordarse de limpiar.

## Consecuencias

- Ninguna dependencia nueva.
- `FormAlert` sigue en uso y no queda código muerto.
- Comprobado en un navegador real, metiendo archivos en el input como lo haría
  una persona: tipo equivocado y exceso de peso se rechazan con su mensaje, sin
  miniatura y con `aria-invalid`; una imagen válida después de un rechazo
  recupera bien. Sin desbordamiento horizontal a 390 px.
- El modo oscuro del proyecto es por clase `.dark` y **nada la activa** hoy.
  Los componentes nuevos usan tokens, así que funcionarán el día que se
  conecte, pero no se ha podido comprobar.
