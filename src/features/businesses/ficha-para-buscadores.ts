import { siteConfig } from "@/config/site";

import type { BusinessWithCategory } from "./types";
import { facebookUrl, instagramUrl, phoneDigits } from "./utils";

/** schema.org nombra los días en inglés; el índice es `weekday` (0 = domingo). */
const DIAS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

/**
 * La ficha del negocio en el idioma de los buscadores (JSON-LD de
 * schema.org, tipo `LocalBusiness`): nombre, dirección, ubicación, teléfono,
 * horario y redes. Con ella Google puede enseñar el negocio con sus datos en
 * vez de adivinarlos del texto de la página.
 *
 * Solo lleva lo que el negocio ha puesto: un campo vacío no sale, ni
 * siquiera vacío. Un tramo que cierra antes de abrir (de 6 p. m. a 2 a. m.)
 * se escribe tal cual, que es como schema.org dice «pasada la medianoche».
 */
export function fichaParaBuscadores(
  business: BusinessWithCategory,
  siteUrl: string,
) {
  const url = `${siteUrl}/negocios/${business.slug}`;
  const telefono = business.phone ?? business.whatsapp;
  const digitos = telefono ? phoneDigits(telefono) : "";
  const redes = [
    business.website,
    business.instagram ? instagramUrl(business.instagram) : null,
    business.facebook ? facebookUrl(business.facebook) : null,
  ].filter((enlace): enlace is string => Boolean(enlace));
  const imagenes = [business.cover_url, business.logo_url].filter(
    (imagen): imagen is string => Boolean(imagen),
  );
  const horario = (business.hours ?? []).map((tramo) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: DIAS[tramo.weekday],
    opens: tramo.opens_at.slice(0, 5),
    closes: tramo.closes_at.slice(0, 5),
  }));

  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": url,
    url,
    name: business.name,
    ...(business.description ? { description: business.description } : {}),
    ...(imagenes.length > 0 ? { image: imagenes } : {}),
    ...(business.logo_url ? { logo: business.logo_url } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: business.address,
      addressLocality: siteConfig.city.name,
      addressRegion: siteConfig.city.name,
      addressCountry: "SV",
    },
    ...(business.latitude != null && business.longitude != null
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: business.latitude,
            longitude: business.longitude,
          },
        }
      : {}),
    ...(digitos
      ? { telephone: `+${digitos.length === 8 ? "503" : ""}${digitos}` }
      : {}),
    ...(horario.length > 0 ? { openingHoursSpecification: horario } : {}),
    ...(redes.length > 0 ? { sameAs: redes } : {}),
  };
}
