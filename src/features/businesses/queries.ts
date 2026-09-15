import "server-only";

import { notFound } from "next/navigation";
import { cache } from "react";

import { requireUser } from "@/features/auth/session";
import { createClient } from "@/lib/supabase/server";

import type {
  BusinessHour,
  BusinessRole,
  BusinessWithCategory,
  MyBusiness,
} from "./types";

/**
 * Columnas que se piden siempre junto con la categoría resuelta.
 * `location` se omite a propósito: para leer coordenadas están `latitude` y
 * `longitude`, que son columnas generadas y legibles.
 */
const BUSINESS_SELECT =
  "id, slug, name, description, logo_url, cover_url, address, latitude, longitude, phone, whatsapp, website, instagram, facebook, status, is_verified, status_note, created_by, created_at, updated_at, category_id, category:categories(id, name, slug, icon)";

/**
 * Negocios publicados, para el directorio público.
 *
 * No hace falta filtrar por estado: la política RLS ya limita a los aprobados
 * cuando quien consulta no es del equipo. Se filtra igualmente para que un
 * miembro no vea sus propios negocios pendientes mezclados en el directorio.
 */
export async function getApprovedBusinesses(options?: {
  categoryId?: string;
}): Promise<BusinessWithCategory[]> {
  const supabase = await createClient();

  let query = supabase
    .from("businesses")
    .select(BUSINESS_SELECT)
    .eq("status", "approved")
    .order("is_verified", { ascending: false })
    .order("name", { ascending: true });

  // Se filtra por id y no por el slug de la relación embebida: en PostgREST
  // eso último exigiría un join interno y devolvería filas con la categoría a
  // null en vez de excluirlas.
  if (options?.categoryId) {
    query = query.eq("category_id", options.categoryId);
  }

  const { data } = await query;

  return (data ?? []) as unknown as BusinessWithCategory[];
}

/** Perfil público. Devuelve null si no existe o si quien consulta no puede verlo. */
export async function getBusinessBySlug(
  slug: string,
): Promise<BusinessWithCategory | null> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("businesses")
    .select(BUSINESS_SELECT)
    .eq("slug", slug)
    .maybeSingle();

  return (data ?? null) as unknown as BusinessWithCategory | null;
}

export async function getBusinessHours(
  businessId: string,
): Promise<BusinessHour[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("business_hours")
    .select("*")
    .eq("business_id", businessId)
    .order("weekday", { ascending: true })
    .order("opens_at", { ascending: true });

  return data ?? [];
}

/** Negocios que administra el usuario actual, con su rol en cada uno. */
export const getMyBusinesses = cache(async (): Promise<MyBusiness[]> => {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const { data } = await supabase
    .from("business_members")
    .select(`role, business:businesses(${BUSINESS_SELECT})`)
    .eq("user_id", user.id);

  return (data ?? [])
    .filter((row) => row.business !== null)
    .map((row) => ({
      ...(row.business as unknown as BusinessWithCategory),
      role: row.role as BusinessRole,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
});

/**
 * Negocio del panel, comprobando que el usuario pertenece a él.
 *
 * Si no pertenece, RLS no devuelve la fila y esto responde 404: no se
 * distingue entre "no existe" y "no es tuyo", que es lo correcto para no
 * revelar qué negocios hay registrados.
 */
export async function requireMyBusiness(businessId: string): Promise<{
  business: BusinessWithCategory;
  role: BusinessRole;
}> {
  await requireUser(`/mi-negocio/${businessId}`);

  const businesses = await getMyBusinesses();
  const found = businesses.find((item) => item.id === businessId);

  if (!found) {
    notFound();
  }

  const { role, ...business } = found;

  return { business, role };
}
