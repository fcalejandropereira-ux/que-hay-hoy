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
  /**
   * La imagen de la marca para las vistas previas (`app/opengraph-image.png`).
   * Una página que declara su propio `openGraph` deja de heredarla y tiene
   * que nombrarla.
   */
  ogImage: "/opengraph-image.png",
  /**
   * Direcciones por las que se entró antes del dominio propio. El proxy las
   * manda con un 308 a `NEXT_PUBLIC_SITE_URL`, conservando ruta y consulta:
   * así siguen valiendo los enlaces ya compartidos y los de correos viejos.
   * Las vistas previas de Vercel no están aquí y siguen funcionando.
   */
  legacyHosts: ["que-hay-hoy-three.vercel.app"],
  /**
   * Cómo hablar con la plataforma. Mientras el cobro sea manual (ADR 0025),
   * pasar a Pro empieza por un mensaje aquí.
   *
   * WhatsApp en formato internacional sin «+» ni espacios, como lo pide
   * wa.me. Vacío: el botón no se pinta.
   */
  contact: {
    whatsapp: "50377875743",
  },
  /**
   * Quién responde de la web ante quien la usa: lo que firman la política de
   * privacidad y los términos. Es una persona natural (2026-10-03).
   *
   * El correo es el del dominio (2026-10-14): ImprovMX lo reenvía al Gmail
   * del titular, que responde como contacto@ por el SMTP de Resend. Ver
   * docs/DEPLOY.md, paso 6.
   *
   * Vacío: esas páginas lo marcan como pendiente, resaltado, en vez de
   * publicar un hueco que no se ve.
   */
  legal: {
    titular: "Alejandro Pereira",
    correo: "contacto@quehayhoysv.com",
  },
  /**
   * A quién avisa la web cuando algo falla (ADR 0036). Un correo por error
   * nuevo, no uno por cada vez que se repite. Vacío: no se avisa, pero el
   * error se sigue apuntando y se ve en /admin.
   */
  avisoDeErrores: "fcalejandropereira@gmail.com",
  city: {
    slug: "san-miguel",
    name: "San Miguel",
    country: "El Salvador",
    /** Centro aproximado de la ciudad. Solo para encuadres de mapa por defecto. */
    center: { lat: 13.4833, lng: -88.1833 },
    timeZone: "America/El_Salvador",
    /**
     * Desfase fijo respecto a UTC, en minutos.
     *
     * El Salvador no aplica horario de verano, así que el desfase es constante
     * todo el año. Eso permite convertir las horas que escribe un negocio sin
     * depender de la zona horaria del servidor ni de una librería de fechas.
     * Al expandirse a otros países (Fase 12) habrá que sustituirlo por un
     * cálculo real por zona.
     */
    utcOffsetMinutes: -360,
  },
} as const;

export type SiteConfig = typeof siteConfig;
