import type { NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/session";

/**
 * Proxy (antes `middleware`, renombrado en Next.js 16).
 *
 * Única responsabilidad por ahora: mantener viva la sesión de Supabase
 * refrescando el token en cada navegación. La autorización real NO se decide
 * aquí — vive en las políticas RLS de Postgres y en las comprobaciones
 * server-side de cada ruta. Ver `docs/SECURITY.md`.
 */
export async function proxy(request: NextRequest) {
  return updateSession(request);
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
