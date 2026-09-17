import "server-only";

/**
 * Rechazo de contraseñas que ya están en una filtración conocida.
 *
 * Es lo mismo que hace la opción «Leaked password protection» de Supabase,
 * que solo existe a partir del plan Pro. La API pública de HaveIBeenPwned es
 * gratuita y no pide cuenta, así que aquí se llama directamente.
 *
 * **La contraseña no sale de este servidor.** El método se llama k-anonimato:
 *
 *   1. Se calcula el SHA-1 de la contraseña.
 *   2. Se envían **solo los 5 primeros caracteres** del hash.
 *   3. El servicio devuelve todos los sufijos que empiezan por ese prefijo,
 *      que son del orden de 800 hashes distintos.
 *   4. La comparación se hace aquí.
 *
 * HaveIBeenPwned nunca ve la contraseña, ni su hash completo, ni sabe cuál de
 * los 800 sufijos que devolvió era el que se buscaba. La cabecera
 * `Add-Padding` hace además que todas las respuestas tengan un tamaño
 * parecido, para que el número de resultados no delate el prefijo consultado
 * a quien mire el tráfico.
 *
 * SHA-1 está roto para firmar, pero aquí no se usa como garantía
 * criptográfica: es el índice del catálogo de HaveIBeenPwned y nada más.
 *
 * Ver `docs/decisions/0023-contrasenas-filtradas.md`.
 */

const API = "https://api.pwnedpasswords.com/range";

/** Más que esto, y el registro se vuelve una espera incómoda. */
const TIEMPO_MAXIMO_MS = 2500;

export type ResultadoFiltrada =
  | { filtrada: true; veces: number }
  | { filtrada: false }
  | { filtrada: "desconocido" };

/**
 * ¿Esta contraseña aparece en alguna filtración conocida?
 *
 * Devuelve `"desconocido"` cuando no se pudo comprobar —sin red, servicio
 * caído, respuesta rara—. **Quien llama debe dejar pasar en ese caso**: una
 * plataforma que no deja registrarse porque un tercero está caído es peor
 * problema que una contraseña débil. De eso se encarga `mensajeSiEstaFiltrada`.
 */
export async function contrasenaFiltrada(
  password: string,
): Promise<ResultadoFiltrada> {
  try {
    const hash = await sha1Hex(password);
    const prefijo = hash.slice(0, 5);
    const sufijo = hash.slice(5);

    const respuesta = await fetch(`${API}/${prefijo}`, {
      headers: {
        // Respuestas de tamaño uniforme: el número de sufijos deja de ser una
        // pista sobre qué prefijo se consultó.
        "Add-Padding": "true",
        "User-Agent": "que-hay-hoy",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
    });

    if (!respuesta.ok) {
      console.warn(
        `[contraseñas] HaveIBeenPwned respondió ${respuesta.status}; se deja pasar.`,
      );
      return { filtrada: "desconocido" };
    }

    const cuerpo = await respuesta.text();

    for (const linea of cuerpo.split("\n")) {
      const [candidato, cuenta] = linea.trim().split(":");
      if (candidato !== sufijo) continue;

      const veces = Number.parseInt(cuenta ?? "0", 10);
      // El relleno de `Add-Padding` viene con cuenta 0: son hashes falsos
      // añadidos para igualar el tamaño, no coincidencias reales.
      return veces > 0 ? { filtrada: true, veces } : { filtrada: false };
    }

    return { filtrada: false };
  } catch (error) {
    const motivo = error instanceof Error ? error.message : "desconocido";
    console.warn(
      `[contraseñas] no se pudo comprobar (${motivo}); se deja pasar.`,
    );
    return { filtrada: "desconocido" };
  }
}

/**
 * El mensaje que ve quien intenta usar una contraseña filtrada, o `null` si
 * puede seguir.
 *
 * Dice **por qué** se rechaza, porque si no parece una regla caprichosa y la
 * siguiente que escriba será igual de mala. No dice cuántas veces apareció:
 * el número no ayuda a elegir una mejor y asusta sin motivo.
 */
export async function mensajeSiEstaFiltrada(
  password: string,
): Promise<string | null> {
  const resultado = await contrasenaFiltrada(password);

  if (resultado.filtrada !== true) return null;

  return (
    "Esta contraseña aparece en filtraciones de otras webs, así que ya está " +
    "en las listas que se usan para entrar en cuentas ajenas. Elige otra " +
    "distinta, aunque esta te parezca segura."
  );
}

/** SHA-1 en hexadecimal mayúsculas, que es el formato que usa el catálogo. */
async function sha1Hex(texto: string): Promise<string> {
  const datos = new TextEncoder().encode(texto);
  const digest = await crypto.subtle.digest("SHA-1", datos);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}
