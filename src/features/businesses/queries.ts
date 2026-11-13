import "server-only";

import { notFound } from "next/navigation";
import { cache } from "react";

import { requireUser } from "@/features/auth/session";
import { distanceMeters, type Coordinates } from "@/lib/geo";
import {
  buscarNegociosDeMuestra,
  negocioDeMuestra,
  negociosDeMuestra,
} from "@/lib/muestra/consultas";
import { createClient } from "@/lib/supabase/server";

import type {
  BusinessHour,
  BusinessRole,
  BusinessWithCategory,
  MyBusiness,
  NearbyBusiness,
} from "./types";

/**
 * Columnas que se piden siempre junto con la categoría resuelta.
 * `location` se omite a propósito: para leer coordenadas están `latitude` y
 * `longitude`, que son columnas generadas y legibles.
 *
 * Los tramos del horario viajan con el negocio desde el rediseño: son pocas
 * filas y sin ellos ningún listado podría decir «abierto ahora».
 */
const BUSINESS_SELECT =
  "id, slug, name, description, logo_url, cover_url, address, latitude, longitude, phone, whatsapp, website, instagram, facebook, status, is_verified, status_note, created_by, created_at, updated_at, category_id, category:categories(id, name, slug, icon), hours:business_hours(weekday, opens_at, closes_at)";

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

  const [{ data }, muestra] = await Promise.all([
    query,
    negociosDeMuestra(options),
  ]);
  const businesses = (data ?? []) as unknown as BusinessWithCategory[];

  // Modo muestra (solo en desarrollo), con el mismo orden que la consulta.
  return muestra.length === 0
    ? businesses
    : [...muestra, ...businesses].sort(
        (a, b) =>
          Number(b.is_verified) - Number(a.is_verified) ||
          a.name.localeCompare(b.name),
      );
}

/**
 * Perfil público. Devuelve null si no existe o si quien consulta no puede
 * verlo.
 *
 * Con `cache`: en la página de un negocio lo piden los metadatos y la
 * pantalla, y así es una sola consulta por visita en vez de dos.
 */
export const getBusinessBySlug = cache(
  async (slug: string): Promise<BusinessWithCategory | null> => {
    const muestra = await negocioDeMuestra(slug);
    if (muestra) return muestra;

    const supabase = await createClient();

    const { data } = await supabase
      .from("businesses")
      .select(BUSINESS_SELECT)
      .eq("slug", slug)
      .maybeSingle();

    return (data ?? null) as unknown as BusinessWithCategory | null;
  },
);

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

/**
 * Busca negocios publicados por nombre, descripción o dirección.
 *
 * La consulta la resuelve `search_businesses()` en la base de datos: allí
 * están el vector, el índice y los pesos que deciden el orden. Es una función
 * SECURITY INVOKER, así que RLS sigue aplicándose igual que en cualquier otra
 * lectura. Ver ADR 0015.
 */
export async function searchBusinesses(
  query: string,
  limit = 20,
): Promise<BusinessWithCategory[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .rpc("search_businesses", { p_query: query, p_limit: limit })
    .select(BUSINESS_SELECT);

  return [
    ...(await buscarNegociosDeMuestra(query)),
    ...((data ?? []) as unknown as BusinessWithCategory[]),
  ];
}

/**
 * Negocios cerca de un punto, del más cercano al más lejano.
 *
 * El orden lo decide PostGIS sobre el elipsoide y con el índice GiST. La
 * distancia que se muestra se recalcula aquí solo para la etiqueta, porque una
 * función que devuelve `setof businesses` no puede añadir una columna extra
 * sin escribir a mano la lista completa de columnas, que se quedaría
 * desfasada al primer campo nuevo.
 */
export async function getNearbyBusinesses(options: {
  origin: Coordinates;
  radiusM?: number;
  limit?: number;
}): Promise<NearbyBusiness[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .rpc("businesses_near", {
      p_lat: options.origin.lat,
      p_lng: options.origin.lng,
      p_radius_m: options.radiusM ?? 3000,
      p_limit: options.limit ?? 20,
    })
    .select(BUSINESS_SELECT);

  const businesses = (data ?? []) as unknown as BusinessWithCategory[];

  return businesses.map((business) => ({
    ...business,
    distanceM:
      business.latitude !== null && business.longitude !== null
        ? distanceMeters(options.origin, {
            lat: business.latitude,
            lng: business.longitude,
          })
        : null,
  }));
}

/** Últimos negocios que se han publicado, para el Home. */
export async function getRecentBusinesses(
  limit = 6,
): Promise<BusinessWithCategory[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("businesses")
    .select(BUSINESS_SELECT)
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? []) as unknown as BusinessWithCategory[];
}
