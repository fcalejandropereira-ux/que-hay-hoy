import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";

/**
 * Lo que hace instalable la web: en Android, «Instalar aplicación» o
 * «Añadir a pantalla de inicio» la deja con su icono y su nombre, y se abre
 * sin la barra del navegador. Chrome ya no pide un service worker para eso.
 * En iOS lo hacen `apple-icon.png` y `appleWebApp` del layout raíz.
 *
 * Los colores son el papel de la marca, como `themeColor` en el layout; los
 * iconos salen de `scripts/marca.mjs`.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteConfig.name} — ${siteConfig.city.name}`,
    short_name: siteConfig.shortName,
    description: siteConfig.description,
    lang: siteConfig.locale,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fdfaf3",
    theme_color: "#fdfaf3",
    icons: [
      { src: "/marca/icono-192.png", sizes: "192x192", type: "image/png" },
      { src: "/marca/icono-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/marca/icono-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    // Mantener pulsado el icono: los tres sitios a los que más se va.
    shortcuts: [
      { name: "Solo hoy", url: "/hoy" },
      { name: "Promociones", url: "/promociones" },
      { name: "Buscar", url: "/buscar" },
    ],
  };
}
