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
