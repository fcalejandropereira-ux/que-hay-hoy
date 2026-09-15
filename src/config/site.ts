/**
 * Configuración global del producto.
 *
 * `city` está aislada a propósito: la expansión geográfica (Fase 12) empieza
 * por convertir esto en datos de base de datos, no por reescribir la app.
 * Ver `docs/decisions/0005-geolocalizacion.md`.
 */
export const siteConfig = {
  name: "¿Qué hay hoy?",
  shortName: "Qué hay hoy",
  tagline: "Descubre lo mejor de San Miguel.",
  description:
    "Plataforma local de descubrimiento comercial: promociones, productos, novedades y eventos de los negocios de San Miguel, El Salvador.",
  locale: "es-SV",
  city: {
    slug: "san-miguel",
    name: "San Miguel",
    country: "El Salvador",
    /** Centro aproximado de la ciudad. Solo para encuadres de mapa por defecto. */
    center: { lat: 13.4833, lng: -88.1833 },
    timeZone: "America/El_Salvador",
  },
} as const;

export type SiteConfig = typeof siteConfig;
