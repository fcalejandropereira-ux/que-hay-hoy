# Plantillas de correo de Auth

Supabase no las lee de aquí: se pegan a mano en el panel, en
**Authentication → Emails → Templates**. Viven en el repositorio para que
estén versionadas y se sepa qué hay puesto. Ver
[ADR 0026](../../docs/decisions/0026-correo-con-resend.md).

| Plantilla del panel | Asunto                                          | Archivo                                                  |
| ------------------- | ----------------------------------------------- | -------------------------------------------------------- |
| Confirm sign up     | `Confirma tu correo en ¿Qué hay hoy?`           | [`confirmar-registro.html`](confirmar-registro.html)     |
| Reset password      | `Elige una contraseña nueva para ¿Qué hay hoy?` | [`recuperar-contrasena.html`](recuperar-contrasena.html) |

Solo esas dos: la aplicación no usa enlace mágico, invitaciones, cambio de
correo ni reautenticación.

## El enlace funciona en cualquier navegador

Desde la revisión del 2026-09-25 el botón no usa `{{ .ConfirmationURL }}`
sino un enlace propio a `/auth/callback` con el **`token_hash`**:

```
{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=signup&next=/onboarding
{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/actualizar-clave
```

Con `ConfirmationURL`, el enlace terminaba en un intercambio PKCE que solo
funciona **en el mismo navegador** donde se hizo el registro. Quien se
registraba en Safari y abría el correo en la app de Gmail (que tiene su
propio navegador) veía «el enlace ya no es válido», aunque su cuenta sí había
quedado confirmada. Comprobado en producción el 2026-09-25 con tres registros:
mismo navegador, bien; otro navegador, error; otro navegador con `token_hash`,
bien y con la sesión abierta. El callback ya aceptaba `token_hash` desde la
Fase 1; solo faltaba usarlo.

## Al cambiar una

Editarla aquí, **vaciar** el cuadro del panel antes de pegar el archivo
entero, y mandarse una de prueba. Dos cosas que costaron descubrir el
2026-09-25:

- Si no se vacía, el texto por defecto de Supabase se queda **delante** del
  `<!doctype html>` y sale en el correo. Comprobar que la línea 1 es
  `<!doctype html>` y que «Save changes» queda desactivado al recargar.
- El servidor de Auth tarda **unos minutos** en usar la plantilla guardada.
  Una prueba justo después de guardar puede traer todavía la anterior.

Las variables son las de Supabase (plantillas de Go): `{{ .SiteURL }}`,
`{{ .TokenHash }}` y `{{ .Data.display_name }}`, que es el nombre que se da
al registrarse.

- El logo se carga de `{{ .SiteURL }}/icon.png`, así que sigue a `Site URL`
  si algún día cambia el dominio de la web.
- Diseño de correo, no de web: tablas y estilos en línea, porque Gmail y
  Outlook descartan casi todo lo demás. Los colores son las semillas de
  `src/app/globals.css` escritas a mano; si cambia la marca, hay que
  cambiarlos aquí también.
- Nunito se pide a Google Fonts y solo la aplican Apple Mail e iOS. El resto
  usa la tipografía del sistema, y está bien así.
