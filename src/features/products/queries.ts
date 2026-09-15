import "server-only";

import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import type { Product } from "./types";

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
): Promise<Product[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("products")
    .select("*")
    .eq("business_id", businessId)
    .order("is_available", { ascending: false })
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false });

  return data ?? [];
}

/** Producto concreto, comprobando que pertenece al negocio indicado. */
export async function requireProduct(
  businessId: string,
  productId: string,
): Promise<Product> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("products")
    .select("*")
    .eq("id", productId)
    .eq("business_id", businessId)
    .maybeSingle();

  if (!data) {
    notFound();
  }

  return data;
}
