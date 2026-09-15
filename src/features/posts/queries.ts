import "server-only";

import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import type { PostWithBusiness, PostWithProduct } from "./types";

const POST_SELECT =
  "id, business_id, type, title, body, image_url, product_id, starts_at, ends_at, status, created_at, updated_at, created_by, product:products(id, name, price, image_url)";

/**
 * Publicaciones de un negocio.
 *
 * Quien consulta determina lo que ve, y lo determina RLS: el público solo
 * recibe las publicadas y vigentes; el equipo recibe también borradores,
 * programadas y caducadas. La consulta es la misma en los dos casos.
 */
export async function getBusinessPosts(
  businessId: string,
): Promise<PostWithProduct[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("business_id", businessId)
    .order("starts_at", { ascending: false });

  return (data ?? []) as unknown as PostWithProduct[];
}

export async function requirePost(
  businessId: string,
  postId: string,
): Promise<PostWithProduct> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("id", postId)
    .eq("business_id", businessId)
    .maybeSingle();

  if (!data) {
    notFound();
  }

  return data as unknown as PostWithProduct;
}

/**
 * Columnas del feed: lo de siempre más el negocio que publica.
 *
 * `!inner` sobre el negocio hace que la publicación de un negocio no aprobado
 * se excluya, en vez de aparecer con el negocio a null.
 */
const FEED_SELECT =
  "id, business_id, type, title, body, image_url, product_id, starts_at, ends_at, status, created_at, updated_at, created_by, business:businesses!inner(id, slug, name, logo_url, is_verified), product:products(id, name, price, image_url)";

/**
 * Lo que está vigente ahora mismo en la ciudad. Es el Home.
 *
 * Las tres condiciones de vigencia se repiten aquí aunque RLS ya las aplique
 * para quien no tiene sesión. No es desconfianza: un miembro de un negocio SÍ
 * puede ver sus borradores y su contenido programado, y no debe encontrárselos
 * mezclados en un feed público. Es criterio de producto, no seguridad.
 */
export async function getLivePosts(options?: {
  limit?: number;
  categoryId?: string;
}): Promise<PostWithBusiness[]> {
  const supabase = await createClient();
  const now = new Date().toISOString();

  let query = supabase
    .from("posts")
    .select(FEED_SELECT)
    .eq("status", "published")
    .eq("business.status", "approved")
    .lte("starts_at", now)
    .or(`ends_at.is.null,ends_at.gt.${now}`)
    .order("starts_at", { ascending: false })
    .limit(options?.limit ?? 12);

  if (options?.categoryId) {
    query = query.eq("business.category_id", options.categoryId);
  }

  const { data } = await query;

  return (data ?? []) as unknown as PostWithBusiness[];
}
