# 0036 — Aviso de errores por correo, sin servicio nuevo

**Fecha:** 2026-10-07 · **Estado:** aceptada · **Fase:** prelanzamiento

## Contexto

Un fallo solo dejaba rastro en los registros de Vercel, que nadie mira a
diario, y los del navegador ni eso. La primera noticia de un error iba a ser
un usuario que lo contara, si lo contaba. Antes de abrir al público hace
falta enterarse primero.

## Decisión

Con lo que ya hay —Supabase, Resend y el secreto de escritura—, sin Sentry
ni ningún servicio nuevo:

- **Servidor:** `src/instrumentation.ts` (`onRequestError`) recibe cada
  error al pintar, en Server Actions, Route Handlers y el proxy.
- **Navegador:** `ReportarErrores`, en el layout raíz, escucha `error` y
  `unhandledrejection`; `app/error.tsx` manda los que no traen `digest` (los
  que traen `digest` vienen del servidor y ya se apuntaron). Van a
  `/api/errores`, como mucho tres por página cargada. Se descarta el ruido
  ajeno: «Script error.», extensiones, ResizeObserver.
- **Dónde se guardan:** `public.app_errors`. Se escribe solo por
  `report_app_error`, con el secreto del servidor (ADR 0021); solo la lee la
  administración. Se borra lo de más de 90 días.
- **Cuándo hay correo:** la función decide. La primera vez que aparece un
  error (mismo origen y mismo principio del mensaje) en una hora, y como
  mucho 10 correos por hora. Lo manda Resend a `siteConfig.avisoDeErrores`.
- **Dónde se ven todos:** `/admin/errores`, los últimos 100.
- **Solo en producción** (`VERCEL_ENV=production`): local y las vistas
  previas usan la misma base, y un error de desarrollo no es un aviso.

Se descartó Sentry (plan gratuito suficiente, pero un servicio, un SDK y una
cuenta más para avisar de lo mismo) y las alertas de Vercel (de pago).

## Consecuencias

- `/api/errores` es público. Está acotado (campos con tope, programas
  fuera, 500 filas por hora como mucho), pero alguien con ganas puede llenar
  la tabla durante una hora; el correo sigue limitado a 10.
- El mensaje de un error del servidor puede llevar detalles de la base de
  datos. Solo llega al correo de avisos y a la administración, nunca al
  visitante.
- Sin `RESEND_API_KEY` el error se apunta igual y se ve en `/admin/errores`;
  solo falta el correo.
