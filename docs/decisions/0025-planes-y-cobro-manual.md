# 0025 — El plan es un historial de pagos, y los límites los pone la base de datos

**Fecha:** 2026-09-23 · **Estado:** aceptada · **Fase:** 9

## Contexto

La Fase 9 empieza a cobrar. El dueño decidió tres cosas:

- **Freemium con plan mensual.** Gratis y Pro, a **$9.99 al mes**.
- **Cobro manual por ahora.** Sin pasarela: el negocio paga por transferencia
  o en efectivo y un administrador lo registra.
- **Pro desbloquea cuatro cosas:** publicaciones vigentes sin límite,
  promociones sin límite, catálogo sin límite y la audiencia completa.

Límites del plan Gratis:

| Recurso                         | Gratis            | Pro                                   |
| ------------------------------- | ----------------- | ------------------------------------- |
| Publicaciones vigentes a la vez | 3                 | Sin límite                            |
| …de ellas, promociones          | 1                 | Sin límite                            |
| Productos en el catálogo        | 10                | Sin límite                            |
| Audiencia                       | Totales de 7 días | 7/30/90 días, serie diaria y desglose |

«Vigente» es publicada, sin terminar y no retirada. Lo programado para más
adelante cuenta, porque va a ocupar su sitio igual. Los borradores, lo
archivado y lo caducado no cuentan.

## Decisión

### El plan no es una columna, es un historial

`subscriptions` guarda **un periodo pagado por fila**. Un negocio es Pro
mientras tenga un periodo no anulado que cubra el momento actual.

- **Caduca solo.** No hace falta una tarea programada que pase a nadie a
  Gratis el día 31. Una columna `plan` sí la necesitaría, y el día que esa
  tarea fallara, alguien seguiría siendo Pro sin pagar.
- **Cada pago queda escrito.** Importe, medio, quién lo registró y cuándo. Un
  pago mal registrado **se anula con motivo**, no se borra: es un libro de
  caja.
- **Renovar antes de tiempo no hace perder días.** El periodo nuevo empieza
  donde acaba el que está en vigor.
- **La pasarela, cuando llegue, escribe en la misma tabla.** Nada de lo que
  lee el plan depende de cómo llegó el dinero.

Nadie escribe en `subscriptions` por la API. Registrar y anular pasan por
`admin_add_subscription` y `admin_void_subscription`, con las mismas garantías
que las funciones de moderación del [ADR 0020](0020-moderacion.md).

### Los límites viven en triggers

Un límite que solo comprueba el formulario lo salta cualquiera con la clave
publicable, que está en el HTML de todas las páginas. Por eso lo aplican
triggers `BEFORE INSERT/UPDATE` en `posts` y `products`, con un SQLSTATE
propio (`QH402`) y el recurso agotado en el `HINT`. La aplicación traduce ese
par a un mensaje que dice qué hacer.

La aplicación **también** lo comprueba antes, pero por otro motivo: para no
subir la imagen de algo que no se va a poder guardar. Esa comprobación puede
equivocarse; la del trigger no.

Un candado consultivo por negocio impide que dos altas simultáneas vean «2 de
3» y acaben en 4 de 3.

### Los números están escritos una sola vez

`private.plan_limit()` es el único sitio donde dice 3, 1, 10 y 7. Los
triggers la usan para impedir y `business_plan_status()` para enseñar. La
aplicación no repite ningún número, así que no puede decir «te queda sitio» y
que luego el trigger diga que no.

### Bajar de plan no quita nada

Cuando Pro caduca, **lo publicado sigue publicado.** Lo que se impide es
añadir más mientras se esté por encima del límite. Editar lo que ya estaba
vigente no pide sitio nuevo, así que un negocio con 8 publicaciones puede
seguir corrigiendo una errata en cualquiera de ellas.

Ocultar contenido al dejar de pagar castigaría a quien busca en la web, no al
negocio, y convertiría la caducidad en algo que hay que vigilar.

Por la misma razón, **restituir una publicación retirada** no pasa por el
límite: es una decisión de moderación, no del negocio.

### La audiencia se recorta en la base de datos

Las tres funciones de la Fase 6 mantienen su contrato. `business_audience_totals`
recorta el periodo a 7 días en Gratis en vez de fallar, para que un enlace
guardado a «90 días» siga funcionando. La serie diaria y el desglose por
método niegan con `QH402`.

## Consecuencias

- **La pantalla no tiene botón de pagar.** Tiene un botón de WhatsApp hacia la
  plataforma (`siteConfig.contact.whatsapp`). Si está vacío, no se pinta.
- **El dueño es administrador y dueño de un negocio a la vez**, y los límites
  le aplican igual. Si quiere su cafetería en Pro, se registra el pago como
  a cualquier otro, con importe 0 si es una cortesía.
- **Anular un periodo intermedio deja un hueco** en la cadena. El periodo
  siguiente conserva sus fechas. Es lo correcto para corregir un error, y
  poco probable con un solo periodo al mes.
- **No hay aviso de caducidad.** Avisar «te quedan 3 días» necesita correo, y
  el correo sigue pendiente de la Fase 8. _Resuelto el 2026-09-26 en el
  [ADR 0029](0029-aviso-de-caducidad.md)._

## Aplazado a propósito

- **La pasarela de pago.** Encima de esta base: su webhook llamará a una
  función equivalente a `admin_add_subscription`. El 2026-09-25 el dueño
  decidió no hacerla por ahora: Pro se cotiza y se paga por WhatsApp.
- **Posición preferente para Pro** en el Home o en las categorías. Cambia el
  orden de lo que ve el público, y eso merece una decisión propia.
- **Factura o recibo.** Por ahora el comprobante es el de la transferencia.
