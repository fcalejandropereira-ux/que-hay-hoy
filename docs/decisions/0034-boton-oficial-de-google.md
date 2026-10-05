# 0034 — El botón oficial de Google, en la propia web

**Fecha:** 2026-10-04 · **Estado:** aceptada · **Fase:** prelanzamiento

## Contexto

«Continuar con Google» (2026-10-03) redirige a Supabase, que redirige a
Google. Google nombra en su pantalla a quien recibe la vuelta, así que dice
«para continuar a yppodpymouneydmuqxtx.supabase.co»: una dirección que nadie
reconoce, justo en el momento de dar sus datos. Cambiarla por la nuestra
exige el dominio personalizado de Supabase, que obliga al plan Pro (unos
35 $ al mes).

## Decisión

**Google Identity Services** (`accounts.google.com/gsi/client`), el script de
Google para su botón oficial y para One Tap, cargado solo en `/login` y
`/registro`. Google habla con quehayhoysv.com y devuelve un token de
identidad firmado; una Server Action lo canjea con
`supabase.auth.signInWithIdToken`, que comprueba la firma, que el token es
para nuestro Client ID y el nonce.

- **Nonce**: la página genera uno al azar, manda su SHA-256 a Google (que lo
  firma dentro del token) y el original a Supabase. Un token interceptado
  no sirve sin el nonce de la página que lo pidió.
- **One Tap** sale en esas dos páginas, no en toda la web: el visitante no
  necesita cuenta para nada (sección 4 del plan de prelanzamiento) y un
  aviso de «inicia sesión» en la portada le diría lo contrario.
- **Respaldo**: el formulario de siempre (redirección por supabase.co) se ve
  hasta que Google pinta su botón, y se queda si el script no carga. Sin
  `NEXT_PUBLIC_GOOGLE_CLIENT_ID` no se carga nada de Google: todo sigue como
  antes.
- Sin paquete de tipos: los cuatro métodos que se usan van declarados en el
  propio componente.

Se descartó el dominio personalizado de Supabase por coste.

## Consecuencias

- En Google Cloud, el cliente web tiene que tener como **orígenes de
  JavaScript** la web y localhost; sin eso el botón sale pero falla. Pasos en
  `docs/DEPLOY.md`.
- Un script de terceros en dos páginas. No hay CSP de scripts (ver
  `next.config.ts`); si algún día se pone, tendrá que permitir
  `accounts.google.com` en `script-src`, `frame-src` y `connect-src`.
- El logo en la ventana de Google sigue necesitando la verificación de
  marca, que es aparte y ahora sí puede salir bien: Google ve nuestro dominio.
