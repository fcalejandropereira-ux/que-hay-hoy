import type { ContactMethod } from "./types";

/**
 * Texto de búsqueda tal como se guarda en el flujo de eventos.
 *
 * Se normaliza para que "Café", "cafe " y "CAFE" cuenten como la misma
 * búsqueda al agregarlas, y se recorta a los 120 caracteres que admite la
 * columna. El acento se conserva: lo que interesa medir es qué escribe la
 * gente, no cómo lo interpreta el buscador.
 */
export function normalizeQuery(query: string): string {
  return query.trim().replace(/\s+/g, " ").toLowerCase().slice(0, 120);
}

export const CONTACT_METHOD_LABEL: Record<ContactMethod, string> = {
  whatsapp: "WhatsApp",
  phone: "Llamar",
  directions: "Cómo llegar",
  website: "Sitio web",
  instagram: "Instagram",
  facebook: "Facebook",
};

/**
 * Variación entre dos periodos, en porcentaje entero.
 *
 * Devuelve null cuando no hay con qué comparar. Es deliberado: un negocio que
 * pasa de 0 a 3 personas no ha crecido "un infinito por ciento", simplemente
 * antes no había datos, y enseñar un número ahí sería inventárselo.
 */
export function variacion(actual: number, previo: number): number | null {
  if (previo === 0) return null;
  return Math.round(((actual - previo) / previo) * 100);
}
