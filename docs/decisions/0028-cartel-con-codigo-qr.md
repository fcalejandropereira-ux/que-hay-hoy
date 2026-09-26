# 0028 — El cartel con código QR, y la primera dependencia para dibujarlo

**Fecha:** 2026-09-25 · **Estado:** aceptada · **Fase:** transversal

## Contexto

La plataforma tiene un problema presente, y es el de cualquier directorio que
empieza: **los negocios ya tienen clientes, pero esos clientes no saben que
el negocio está aquí**. Cada uno que llega por su cuenta es un visitante que
además vuelve, y que el negocio ve en su audiencia.

La herramienta de siempre en el comercio local es un cartel en el mostrador.

## Decisión

`/mi-negocio/[id]/cartel`: un cartel A4 con la marca, el nombre del negocio y
un código QR que lleva a su perfil. Se imprime con el diálogo del navegador,
que también guarda en PDF, y el código se descarga suelto (SVG) para ponerlo
en un menú o un volante.

- **El enlace es el de producción** (`NEXT_PUBLIC_SITE_URL`), no el de la
  página desde la que se imprime: un cartel impreso tiene que seguir
  funcionando aunque se imprima desde una vista previa.
- **Una sola hoja**: `@page { size: A4; margin: 0 }`, todo lo que no es el
  cartel lleva `data-no-imprimir`, y `print-color-adjust: exact` obliga a
  imprimir el fondo ámbar, que los navegadores se saltan por defecto.
  Comprobado generando el PDF: una página de 595 × 842 puntos.
- **Si el negocio está en revisión**, la pantalla lo avisa: el código ya
  está listo, pero quien lo escanee verá «no encontrado» hasta que se apruebe.

### Por qué una dependencia, y por qué `uqr`

Codificar un QR (Reed-Solomon, máscaras, versiones) no se escribe a mano en
un proyecto así, y hacerlo mal da códigos que unos móviles leen y otros no.

Se eligió **`uqr`**: sin dependencias, licencia MIT, mantenido (última versión
de 2026), y que devuelve **la matriz** además del SVG. La alternativa obvia,
`qrcode`, arrastra `yargs` y `pngjs` para una línea de comandos que aquí no
se usa. Se instala con versión exacta.

El dibujo es nuestro (`features/businesses/qr.ts`): los tres ojos redondeados
como las curvas del logo, y los puntos de datos cuadrados y enteros, que es
lo que leen bien los móviles baratos.

- **Corrección de errores Q (25 %)**: aguanta un cartel arrugado o un reflejo.
- **Margen de cuatro módulos**, el de la norma.
- **Tinta sobre blanco**: es el único color literal de la aplicación y es a
  propósito. Un lector de QR distingue claro y oscuro, y el ámbar se lee
  como claro.

**Comprobado**: el QR del cartel, capturado de la pantalla, se descodifica
con `jsQR` y devuelve exactamente la URL del perfil.

## Consecuencias

- Una dependencia más en producción, pequeña y sin dependencias propias.
- Medir cuántas visitas llegan por el cartel pediría marcar la URL
  (`?ref=cartel`) y guardar el origen en la analítica. No se hace todavía:
  sin carteles en la calle no hay nada que medir.
