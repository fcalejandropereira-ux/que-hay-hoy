/**
 * Contrato común de las Server Actions que respaldan un formulario.
 *
 * Se consume desde los componentes con `useActionState`. Mantener una sola
 * forma para todos los formularios evita reinventar el manejo de errores en
 * cada pantalla.
 */
export type FormState = {
  /** Error general: credenciales incorrectas, fallo de red, límite de envíos. */
  error?: string;
  /** Errores por campo, tal como los devuelve `z.flattenError`. */
  fieldErrors?: Record<string, string[] | undefined>;
  /** Mensaje de confirmación cuando la acción no navega a otra pantalla. */
  success?: string;
};

export const emptyFormState: FormState = {};

/**
 * Lee un campo de texto de un FormData. Devuelve cadena vacía si no existe,
 * para que la validación de Zod produzca un mensaje claro en vez de un error
 * de tipos.
 */
export function readField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/** Cabecera que pone el proxy con la ruta pedida (ver `src/proxy.ts`). */
export const RUTA_PEDIDA = "x-qhh-ruta";

/**
 * `ruta?next=destino`, o la ruta a secas si no hay destino. Para llevar el
 * destino de pantalla en pantalla: entrar → crear cuenta → perfil → destino.
 */
export function conNext(ruta: string, next: string | null | undefined): string {
  const destino = safeRedirect(next, "");
  return destino ? `${ruta}?next=${encodeURIComponent(destino)}` : ruta;
}

/**
 * Valida que una URL de redirección sea interna.
 *
 * Sin esta comprobación, `?next=https://sitio-malicioso.com` convertiría el
 * login en un redirector abierto y utilizable para phishing.
 *
 * No basta con mirar que empiece por `/` y no por `//`: el navegador lee
 * `/\sitio.com` como `//sitio.com` y quita tabuladores y saltos de línea, así
 * que `/%09/sitio.com` también salía fuera (2026-10-15). Se resuelve la ruta
 * igual que la resolvería el navegador y se acepta solo si sigue en casa.
 */
export function safeRedirect(
  next: string | null | undefined,
  fallback: string,
): string {
  if (!next || !next.startsWith("/")) return fallback;

  const casa = "https://casa.invalid";
  let url: URL;
  try {
    url = new URL(next, casa);
  } catch {
    return fallback;
  }
  // `/..//sitio.com` se queda en casa al resolverse, pero devuelve
  // `//sitio.com`, que fuera de aquí vuelve a salir.
  if (url.origin !== casa || url.pathname.startsWith("//")) return fallback;

  return url.pathname + url.search + url.hash;
}

/**
 * Lee todos los valores de un campo repetido, como un grupo de casillas.
 *
 * `formData.get` devolvería solo el primero, que es la forma más silenciosa de
 * perder la mitad de lo que marcó el usuario.
 */
export function readFields(formData: FormData, name: string): string[] {
  return formData
    .getAll(name)
    .filter((value): value is string => typeof value === "string");
}
