/**
 * `fetch` para los clientes de Supabase que aguanta el primer segundo de una
 * sesión recién creada.
 *
 * Auth firma el token con su reloj y PostgREST lo valida con el suyo. Cuando
 * el de PostgREST va una fracción de segundo por detrás, un token recién
 * emitido le parece «del futuro» y lo rechaza con un 401 `PGRST303` («JWT
 * issued at future»), aunque la sesión sea perfectamente válida. Solo pasa
 * en la primera consulta tras iniciar sesión o confirmar la cuenta, porque es
 * la única que llega tan pronto.
 *
 * Pasó en producción el 2026-09-26: alguien confirmó su cuenta, el enlace le
 * llevó a `/onboarding` y la lectura de su perfil volvió vacía por este 401.
 * `requireProfile` lo tomó por «usuario sin perfil» y enseñó la pantalla de
 * error. Los registros de Supabase lo muestran tres veces ese día, todas
 * dentro del segundo siguiente a emitirse el token.
 *
 * Solo se reintenta ese error concreto: cualquier otro 401 (token caducado,
 * firma mala) se devuelve tal cual, igual que antes.
 */
const ESPERAS_MS = [400, 800, 1200];

export const fetchConReintento: typeof fetch = async (input, init) => {
  for (let intento = 0; ; intento++) {
    const respuesta = await fetch(input, init);

    if (respuesta.status !== 401 || intento >= ESPERAS_MS.length) {
      return respuesta;
    }

    const cuerpo = await respuesta
      .clone()
      .text()
      .catch(() => "");
    if (!cuerpo.includes("JWT issued at future")) return respuesta;

    await new Promise((resolver) => setTimeout(resolver, ESPERAS_MS[intento]));
  }
};
