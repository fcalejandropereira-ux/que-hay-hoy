/**
 * Búsqueda de categorías sobre la lista ya cargada, sin tocar la base de datos.
 *
 * El buscador general encuentra negocios y productos por su texto, pero quien
 * escribe "panaderia" muchas veces busca la categoría, no un negocio que se
 * llame así. Con 18 filas en memoria esto es más barato y más predecible que
 * meter las categorías en el índice de texto completo.
 */
import type { Category } from "./types";

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export function matchCategories(
  categories: Category[],
  query: string,
  limit = 4,
): Category[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);

  if (terms.length === 0) return [];

  return categories
    .filter((category) => {
      const name = normalize(category.name);
      return terms.some((term) => name.includes(term));
    })
    .slice(0, limit);
}
