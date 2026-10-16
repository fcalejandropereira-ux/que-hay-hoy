import "server-only";

import { notFound } from "next/navigation";

import {
  buscarProductosDeMuestra,
  productosDeCategoriaDeMuestra,
  productosDeNegocioDeMuestra,
} from "@/lib/muestra/consultas";
import { createClient } from "@/lib/supabase/server";

import type { ProductWithBusiness, ProductWithCategories } from "./types";

/**
 * Columnas del producto, enumeradas en vez de `*`.
 *
 * Desde la Fase 4 la tabla tiene `search_vector`, una columna generada que
 * pesa y que no sirve para pintar nada. Pedir `*` la traería en cada consulta.
 */
const PRODUCT_SELECT =
  "id, business_id, name, description, price, previous_price, image_url, is_available, is_featured, created_at, updated_at";

/** El negocio al que pertenece, para mostrar el producto fuera de su perfil. */
const BUSINESS_REF =
  "business:businesses!inner(id, slug, name, logo_url, is_verified)";

/**
 * Productos de un negocio.
 *
 * El orden es el mismo en el panel y en el perfil público: primero los
 * destacados, después los disponibles, y dentro de cada grupo lo más reciente.
 * Lo agotado queda al final en lugar de esconderse: sigue diciendo qué vende
 * el negocio.
 */
export async function getBusinessProducts(
  businessId: string,
): Promise<ProductWithCategories[]> {
  const muestra = await productosDeNegocioDeMuestra(businessId);
  if (muestra.length > 0) return muestra;

  const supabase = await createClient();

  const { data } = await supabase
    .from("products")
    .select(`${PRODUCT_SELECT}, categories(id, name, slug, icon)`)
    .eq("business_id", businessId)
    .order("is_available", { ascending: false })
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false });

  return (data ?? []) as unknown as ProductWithCategories[];
}

/** Producto concreto, comprobando que pertenece al negocio indicado. */
export async function requireProduct(
  businessId: string,
  productId: string,
): Promise<ProductWithCategories> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("products")
    .select(`${PRODUCT_SELECT}, categories(id, name, slug, icon)`)
    .eq("id", productId)
    .eq("business_id", businessId)
    .maybeSingle();

  if (!data) {
    notFound();
  }

  return data as unknown as ProductWithCategories;
}

/**
 * Busca productos de negocios publicados.
 *
 * Igual que la de negocios, la resuelve una función SECURITY INVOKER en la
 * base de datos: el vector, el índice y los pesos viven allí. Ver ADR 0015.
 */
export async function searchProducts(
  query: string,
  limit = 20,
): Promise<ProductWithBusiness[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .rpc("search_products", { p_query: query, p_limit: limit })
    .select(`${PRODUCT_SELECT}, ${BUSINESS_REF}`);

  return [
    ...(await buscarProductosDeMuestra(query)),
    ...((data ?? []) as unknown as ProductWithBusiness[]),
  ];
}

/**
 * Productos de una categoría, de cualquier negocio.
 *
 * Es lo que aporta `product_categories`: hasta ahora un producto solo podía
 * encontrarse por la categoría de su negocio, y un supermercado que vende pan
 * no aparecía en panaderías.
 *
 * El `!inner` sobre el negocio no es decorativo: sin él, PostgREST devolvería
 * también los productos de negocios pendientes con el negocio a null en vez de
 * excluirlos.
 */
export async function getProductsByCategory(
  categoryId: string,
  limit = 24,
): Promise<ProductWithBusiness[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("products")
    .select(
      `${PRODUCT_SELECT}, ${BUSINESS_REF}, product_categories!inner(category_id)`,
    )
    .eq("product_categories.category_id", categoryId)
    .eq("business.status", "approved")
    .order("is_available", { ascending: false })
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  return [
    ...(await productosDeCategoriaDeMuestra(categoryId)),
    ...((data ?? []) as unknown as ProductWithBusiness[]),
  ];
}
