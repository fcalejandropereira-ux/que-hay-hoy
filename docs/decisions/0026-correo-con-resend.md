# 0026 — El correo sale por Resend, desde un dominio que solo sirve para eso

**Fecha:** 2026-09-25 · **Estado:** aceptada · **Fase:** 8

## Contexto

Supabase manda los correos de autenticación —confirmar el registro, recuperar
la contraseña— por un SMTP integrado que envía unos pocos por hora. Pasado el
límite deja de entregar **sin avisar a nadie**: quien se registra espera un
correo que no llega y se va pensando que la web está rota. Desde el
2026-09-17 el sitio está abierto al público, así que eso ya no le pasaba solo
al dueño probando.

Se había elegido **Resend** como proveedor y **la URL de Vercel** como dirección
del sitio, y esas dos cosas no se llevan: Resend no entrega a terceros hasta
que verificas un dominio propio. Se valoraron dos salidas:

1. **Comprar un dominio y verificarlo solo para el correo**, sin conectarlo
   todavía a la web.
2. **Cambiar a Brevo**, que valida una dirección de remitente suelta, sin
   dominio.

## Decisión

La primera. Se compró **`quehayhoysv.com`** en Vercel (`quehayhoy.com` y
`quehayhoy.app` estaban ocupados). La web sigue en
`que-hay-hoy-three.vercel.app`: el dominio **no está conectado al proyecto**.
_Actualizado el 2026-09-26_: la web ya vive en `quehayhoysv.com` (ver el
paso 6 de [`DEPLOY.md`](../DEPLOY.md)). Los registros de correo no cambiaron.

- **DNS.** Los registros de Resend (región `us-east-1`) los creó Resend con la
  conexión automática de Vercel: `MX` y `TXT` de SPF en `send`, y la clave
  DKIM en `resend._domainkey`. Encima se añadió `_dmarc` con `p=none`, que
  solo observa: Gmail y Yahoo lo miran, y sin él el correo cae antes en spam.
- **SMTP en Supabase.** `smtp.resend.com:465`, usuario `resend`, y como
  contraseña una clave de Resend con permiso **solo de envío** y limitada a
  este dominio. Remitente `no-responder@quehayhoysv.com`, con el nombre
  «¿Qué hay hoy?».
- **La clave no pasa por el repositorio ni por nadie más**: va de Resend al
  panel de Supabase. No hay nada que rotar en Vercel.
- **Plantillas en español** en [`supabase/templates/`](../../supabase/templates/),
  versionadas aquí y pegadas a mano en el panel, igual que el resto de ajustes
  de Auth. Las que Supabase trae por defecto están en inglés.

## Por qué no Brevo

El dominio iba a hacer falta igual: para que la web tenga una dirección propia,
y para que los avisos de caducidad de Pro (aplazados en la Fase 9) salgan de un
remitente reconocible. Con Brevo se pagaba la migración ahora y el dominio
después. Un remitente `@gmail.com` enviado por un tercero, además, falla DMARC
por diseño.

## Consecuencias

- **Comprobado el 2026-09-25**: un registro con un buzón ajeno recibió la
  confirmación en un segundo, firmada con DKIM `d=quehayhoysv.com` y con
  Return-Path en `send.quehayhoysv.com`, es decir, alineada para DMARC. El
  enlace llevaba a la URL de Vercel, no a localhost.
- **Conectar el dominio a la web más adelante no toca el correo.** Los
  registros viven en subdominios (`send`, `resend._domainkey`, `_dmarc`) y no
  chocan con los de la raíz. Lo que sí hay que hacer ese día está en el paso 6
  de [`DEPLOY.md`](../DEPLOY.md): `Site URL`, `Redirect URLs` y
  `NEXT_PUBLIC_SITE_URL` tienen que decir lo mismo.
- **Hay dos límites de envío.** El del plan gratuito de Resend, y otro que
  Supabase aplica por su cuenta a los correos de Auth (**Authentication → Rate
  Limits**). Con el tráfico de hoy sobran los dos. Si algún día se quedan
  cortos, el síntoma es el mismo de antes: correos que no llegan sin error
  visible.
- El dominio se renueva solo cada año (11,25 USD el primero).
