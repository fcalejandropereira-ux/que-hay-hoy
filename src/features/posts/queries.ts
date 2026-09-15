import "server-only";

import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import type { PostWithProduct } from "./types";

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
