import type { AuthError } from "@supabase/supabase-js";

/**
 * Traduce los errores de Supabase Auth a mensajes para la persona que los va
 * a leer.
 *
 * Dos criterios:
 * - No revelar si un correo está registrado o no (evita enumerar usuarios).
 * - Explicar qué hacer a continuación, no solo qué falló.
 */
export function authErrorMessage(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return "Correo o contraseña incorrectos.";
    case "email_not_confirmed":
      return "Todavía no has confirmado tu correo. Revisa tu bandeja de entrada y abre el enlace que te enviamos.";
    case "weak_password":
      return "La contraseña es demasiado débil. Usa al menos 8 caracteres y combina letras y números.";
    case "same_password":
      return "La contraseña nueva es igual a la anterior.";
    case "over_email_send_rate_limit":
      return "Hemos enviado demasiados correos en poco tiempo. Espera unos minutos e inténtalo de nuevo.";
    case "over_request_rate_limit":
      return "Demasiados intentos seguidos. Espera un momento antes de volver a intentarlo.";
    case "signup_disabled":
      return "El registro está desactivado temporalmente.";
    case "email_address_invalid":
      return "Ese correo electrónico no es válido.";
    case "session_expired":
    case "flow_state_expired":
      return "El enlace ha caducado. Solicita uno nuevo.";
    default:
      return "No pudimos completar la operación. Inténtalo de nuevo en unos momentos.";
  }
}
