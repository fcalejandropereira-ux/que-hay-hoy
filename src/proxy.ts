import type { NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/session";
import { ensureVisitorId, setVisitorCookie } from "@/lib/visitor";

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
 * El orden importa: el identificador se escribe en la petición ANTES de
 * construir la respuesta, porque `NextResponse.next({ request })` congela las
 * cabeceras en ese momento. Al revés, el primer evento de cada visitante se
 * perdería.
 */
export async function proxy(request: NextRequest) {
  const { visitorId, esNuevo } = ensureVisitorId(request);

  const response = await updateSession(request);

  if (esNuevo) {
    setVisitorCookie(response, visitorId);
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
