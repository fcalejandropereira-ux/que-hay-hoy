import "server-only";

import { cache } from "react";

import { negociosDeMuestra } from "@/lib/muestra/consultas";
import { createClient } from "@/lib/supabase/server";

import type { Category } from "./types";

/**
 * Categorías activas, en el orden en que deben mostrarse.
 *
 * Son datos de referencia que cambian muy poco, así que se piden enteras en
 * lugar de paginarlas. Si algún día crecen mucho, este es el único sitio que
 * habría que tocar.
 */
export const getCategories = cache(async (): Promise<Category[]> => {
  const supabase = await createClient();

  const { data } = await supabase
    .from("categories")
    .select("*")
    .order("position", { ascending: true })
    .order("name", { ascending: true });

  return data ?? [];
});

/**
 * Cuántos negocios publicados hay en cada categoría.
 *
 * Se cuenta aquí y no con un `count` por categoría: son pocas filas de una
 * sola columna, y dieciocho consultas para pintar una pantalla serían
 * dieciocho viajes a la base de datos.
 */
export const getCategoryCounts = cache(
  async (): Promise<Map<string, number>> => {
    const supabase = await createClient();

    const { data } = await supabase
      .from("businesses")
      .select("category_id")
      .eq("status", "approved");

    const cuentas = new Map<string, number>();
    const muestra = (await negociosDeMuestra()).map((negocio) => ({
      category_id: negocio.category_id,
    }));
    for (const fila of [...(data ?? []), ...muestra]) {
      if (!fila.category_id) continue;
      cuentas.set(fila.category_id, (cuentas.get(fila.category_id) ?? 0) + 1);
    }
    return cuentas;
  },
);

/**
 * Categoría por slug, buscando en la lista ya cargada.
 *
 * Son 18 filas cacheadas por petición: una consulta más a la base de datos
 * costaría más que recorrerlas. Devuelve null si no existe o está desactivada,
 * y la pantalla responde 404.
 */
export async function getCategoryBySlug(
  slug: string,
): Promise<Category | null> {
  const categories = await getCategories();

  return categories.find((category) => category.slug === slug) ?? null;
}
