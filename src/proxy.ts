import { NextResponse, type NextRequest } from "next/server";

import { siteConfig } from "@/config/site";
import { env } from "@/lib/env";
import { RUTA_PEDIDA } from "@/lib/forms";
import { COOKIE_MUESTRA } from "@/lib/muestra/cookie";
import { updateSession } from "@/lib/supabase/session";
import { ensureVisitorId, setVisitorCookie } from "@/lib/visitor";

// Sin la dirección canónica: si alguien la pusiera en la lista, el proxy la
// mandaría a sí misma en bucle.
const direccionesAntiguas = new Set<string>(
  siteConfig.legacyHosts.filter((host) => host !== new URL(env.siteUrl).host),
);

/**
 * Proxy (antes `middleware`, renombrado en Next.js 16).
 *
 * Dos responsabilidades, ninguna de ellas de autorización — esa vive en las
 * políticas RLS de Postgres y en las comprobaciones server-side de cada ruta,
 * ver `docs/SECURITY.md`:
 *
 *   1. Mantener viva la sesión de Supabase refrescando el token.
 *   2. Dar al visitante un identificador anónimo para la analítica.
 *
 * Y antes de nada, mandar a quien entre por una dirección antigua al dominio
 * propio (`siteConfig.legacyHosts`).
 *
 * El orden importa: el identificador se escribe en la petición ANTES de
 * construir la respuesta, porque `NextResponse.next({ request })` congela las
 * cabeceras en ese momento. Al revés, el primer evento de cada visitante se
 * perdería.
 */
export async function proxy(request: NextRequest) {
  if (direccionesAntiguas.has(request.nextUrl.hostname)) {
    const { pathname, search } = request.nextUrl;
    // 308 y no 301: conserva el método, y un buscador entiende que es para
    // siempre y pasa el posicionamiento a la dirección nueva.
    return NextResponse.redirect(new URL(pathname + search, env.siteUrl), 308);
  }

  // El modo muestra (`lib/muestra`), solo en desarrollo: `?muestra=1` lo
  // enciende y `?muestra=0` lo apaga, y la dirección vuelve sin el parámetro.
  const muestra = request.nextUrl.searchParams.get("muestra");
  if (process.env.NODE_ENV === "development" && muestra !== null) {
    const limpia = request.nextUrl.clone();
    limpia.searchParams.delete("muestra");
    const respuesta = NextResponse.redirect(limpia);
    if (muestra === "1") {
      respuesta.cookies.set(COOKIE_MUESTRA, "1", {
        path: "/",
        sameSite: "lax",
      });
    } else {
      respuesta.cookies.delete(COOKIE_MUESTRA);
    }
    return respuesta;
  }

  // `null` para un buscador o una vista previa: no cuentan como personas.
  const visitante = ensureVisitorId(request);

  // Un layout no sabe qué ruta pinta. El del panel la necesita para que,
  // tras entrar o crear la cuenta, se vuelva a donde se iba (se sobrescribe
  // siempre: lo que mande el navegador con este nombre no cuenta).
  request.headers.set(
    RUTA_PEDIDA,
    request.nextUrl.pathname + request.nextUrl.search,
  );

  const response = await updateSession(request);

  if (visitante?.esNuevo) {
    setVisitorCookie(response, visitante.visitorId);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Se ejecuta en todas las rutas excepto:
     * - _next/static, _next/image  (assets del build)
     * - favicon y archivos estáticos con extensión conocida
     * Así evitamos refrescar la sesión en peticiones que no la necesitan.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|woff|woff2|ttf)$).*)",
  ],
};
