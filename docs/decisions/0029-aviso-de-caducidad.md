# 0029 — Aviso de caducidad del plan Pro

**Fecha:** 2026-09-26 · **Estado:** aceptada · **Fase:** 9

## Contexto

El plan Pro caduca solo (ADR 0025): cuando termina el último periodo pagado,
el negocio vuelve a Gratis sin que nadie haga nada. Es lo correcto para que
nadie siga siendo Pro sin pagar, pero tiene un coste: **el negocio se entera
cuando ya no puede publicar**. Con el cobro manual, además, el dinero solo
entra si alguien escribe por WhatsApp para renovar.

El aviso quedó pendiente en la Fase 9 porque necesitaba correo. Desde el
ADR 0026 hay correo, con el dominio `quehayhoysv.com` verificado en Resend.

## Decisión

Tres avisos, con las mismas fechas en todos: **siete días antes** de que
termine y **el día que termina**.

1. **Un correo al dueño**, que manda una tarea diaria de Vercel
   (`vercel.json`, a las 14:00 UTC, las 8:00 en San Miguel) contra
   `/api/cron/avisos-de-plan`. Con botón para renovar por WhatsApp.
2. **Un aviso en el panel** del negocio y en su página del plan, desde siete
   días antes hasta treinta después de terminar. Lo ve aunque no abra el
   correo.
3. **Una lista en la administración**, «Pro por renovar»: los que terminan en
   los próximos 14 días o terminaron en los últimos 14, con el WhatsApp del
   negocio y el mensaje escrito. Es para el seguimiento en persona.

### Qué avisar lo decide la base de datos

`plan_expiry_notices_due()` devuelve a quién le toca, con el correo del
dueño, y `mark_plan_expiry_notice_sent()` apunta lo enviado en
`plan_expiry_notices`. La clave de esa tabla incluye el final del periodo: si
el negocio renueva, el periodo nuevo termina otro día y vuelve a tocar aviso.

- **Cuenta el final del último periodo no anulado.** Quien ya renovó no
  recibe nada.
- **Se apunta después de enviar.** Si Resend falla, el aviso sigue pendiente
  y sale al día siguiente.
- **«Vencido» mira tres días atrás**, no solo hoy: si la tarea de un día
  falla, la siguiente todavía lo manda. La tabla impide que salga dos veces.
- **Solo negocios aprobados.** A uno suspendido no se le ofrece renovar.

### Por qué funciones `SECURITY DEFINER` expuestas

La tarea no tiene sesión de nadie, y el correo del dueño vive en
`auth.users`, que ningún rol de la API puede leer. Las dos funciones empiezan
por `private.trusted_writer()`: solo las atiende quien presenta el secreto
que comparten el servidor web y la base de datos (ADR 0021). Sin él
responden 42501, comprobado desde fuera con la clave publicable, con y sin
una cabecera inventada.

La ruta, a su vez, solo atiende a Vercel: exige `Authorization: Bearer
<CRON_SECRET>`, comparado en tiempo constante. Sin `CRON_SECRET` configurado
no atiende a nadie.

### El correo sale por la API de Resend, con un `fetch`

Los correos de Auth los manda Supabase por SMTP con su propia clave. Los de
la aplicación necesitan otra, `RESEND_API_KEY`, limitada a enviar desde
`quehayhoysv.com`. Es una llamada: no justifica el SDK de Resend.

## Consecuencias

- Dos variables nuevas en producción: `RESEND_API_KEY` y `CRON_SECRET`, las
  dos secretas. Sin la primera los avisos no salen y la respuesta de la tarea
  lo dice; nada más se rompe.
- El plan gratuito de Vercel permite tareas **una vez al día**, y la hora
  puede variar dentro de esa hora. Suficiente para un aviso de días.
- Dos avisos más del linter de Supabase por funciones `SECURITY DEFINER`
  ejecutables por `anon`. Esperados, por el motivo de arriba.

## Aplazado

- Avisar también a los gestores del negocio, no solo al dueño.
- Un recibo por cada pago.
- Posición preferente para Pro. Sigue siendo una decisión aparte (ADR 0025).
