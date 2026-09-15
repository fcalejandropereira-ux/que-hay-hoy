import type { MetadataRoute } from "next";

import { env } from "@/lib/env";

/**
 * Qué puede rastrear un buscador.
 *
 * Se cierra todo lo que no es contenido público. No es una medida de
 * seguridad —esas rutas ya responden 404 o piden sesión— sino de higiene: que
 * Google no gaste presupuesto de rastreo en pantallas privadas ni las liste.
 *
 * `/buscar` queda fuera porque sus resultados dependen de un parámetro: una
 * página de búsqueda indexada es contenido duplicado infinito.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/mi-negocio", "/perfil", "/api/", "/buscar"],
    },
    sitemap: `${env.siteUrl}/sitemap.xml`,
  };
}
