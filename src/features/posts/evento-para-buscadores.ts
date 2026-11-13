import { siteConfig } from "@/config/site";

import { proximaOcurrencia } from "./agenda";
import type { FeedPost } from "./types";

/**
 * Un evento en el idioma de los buscadores (JSON-LD de schema.org, tipo
 * `Event`), como la ficha de un negocio (`fichaParaBuscadores`).
 *
 * Con ella Google puede enseñar el evento con su día, su hora y su lugar
 * —«eventos en San Miguel este fin de semana»— en vez de adivinarlos del
 * texto. Solo se escribe para una publicación de tipo evento que **ocurre**:
 * con su día o sus días de la semana (ADR 0030). La fecha es la de la próxima
 * vez (`proximaOcurrencia`); un evento sin fecha concreta no lleva ficha,
 * porque `startDate` es obligatorio y una fecha inventada sería peor que
 * ninguna.
 *
 * El lugar es el negocio que lo publica: aquí todo pasa en un local.
 */
export function eventoParaBuscadores(
  post: FeedPost,
  lugar: {
    name: string;
    slug: string;
    address: string;
    latitude: number | null;
    longitude: number | null;
  },
  siteUrl: string,
  ahora: Date = new Date(),
) {
  if (post.type !== "event") return null;

  const ocurrencia = proximaOcurrencia(post, ahora);
  if (!ocurrencia) return null;

  const negocio = `${siteUrl}/negocios/${lugar.slug}`;
  // Direcciones completas: un buscador no sabe resolver una ruta suelta.
  const imagenes = [post.image_url, post.business?.logo_url]
    .filter((imagen): imagen is string => Boolean(imagen))
    .map((imagen) => new URL(imagen, siteUrl).toString());

  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: post.title,
    url: `${negocio}/${post.id}`,
    // Un evento de todo el día se dice con la fecha sola; uno con hora, con
    // el instante exacto.
    ...(ocurrencia.todoElDia
      ? { startDate: ocurrencia.dia }
      : { startDate: ocurrencia.inicio, endDate: ocurrencia.fin }),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    ...(post.body ? { description: post.body } : {}),
    ...(imagenes.length > 0 ? { image: imagenes } : {}),
    location: {
      "@type": "Place",
      name: lugar.name,
      address: {
        "@type": "PostalAddress",
        streetAddress: lugar.address,
        addressLocality: siteConfig.city.name,
        addressRegion: siteConfig.city.name,
        addressCountry: "SV",
      },
      ...(lugar.latitude != null && lugar.longitude != null
        ? {
            geo: {
              "@type": "GeoCoordinates",
              latitude: lugar.latitude,
              longitude: lugar.longitude,
            },
          }
        : {}),
    },
    organizer: {
      "@type": "Organization",
      name: lugar.name,
      url: negocio,
    },
  };
}
