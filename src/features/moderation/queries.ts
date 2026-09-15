import "server-only";

import { notFound } from "next/navigation";
import { cache } from "react";

import { getCurrentUser } from "@/features/auth/session";
import { createClient } from "@/lib/supabase/server";

import type {
  AdminCounts,
  ModerationEntry,
  PostForReview,
  ReportStatus,
  ReportWithTarget,
} from "./types";
import type { BusinessStatus } from "@/features/businesses/types";
import type { BusinessWithCategory } from "@/features/businesses/types";

/**
 * ¿Quien mira es administrador de la plataforma?
 *
 * La comprobación es una lectura de `platform_admins` restringida por RLS a
 * la propia fila: no hay forma de preguntar por otra persona. La respuesta
 * decide qué se dibuja, nunca qué se puede hacer — lo que se puede hacer lo
 * deciden las funciones `admin_*` de la base de datos, que vuelven a
 * comprobarlo en su primera línea.
 *
 * Va envuelta en `cache` porque la cabecera la consulta en cada página.
 */
export const isPlatformAdmin = cache(async (): Promise<boolean> => {
  const user = await getCurrentUser();
  if (!user) return false;

  const supabase = await createClient();
  const { data } = await supabase
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  return data !== null;
});

/**
 * Exige ser administrador. Si no, 404.
 *
 * No 403: un 403 confirmaría que `/admin` existe. Es el mismo criterio que el
 * panel de negocio, que responde 404 a quien no pertenece.
 */
export const requireAdmin = cache(async (): Promise<string> => {
  const user = await getCurrentUser();
  if (!user) notFound();

  if (!(await isPlatformAdmin())) notFound();

  return user.id;
});

export async function getAdminCounts(): Promise<AdminCounts> {
  const supabase = await createClient();

  const contar = {
    count: "exact" as const,
    head: true,
  };

  const [pendientes, publicados, denuncias, retiradas] = await Promise.all([
    supabase.from("businesses").select("id", contar).eq("status", "pending"),
    supabase.from("businesses").select("id", contar).eq("status", "approved"),
    supabase
      .from("content_reports")
      .select("id", contar)
      .eq("status", "pending"),
    supabase.from("posts").select("id", contar).eq("is_hidden", true),
  ]);

  return {
    negociosPendientes: pendientes.count ?? 0,
    negociosPublicados: publicados.count ?? 0,
    denunciasPendientes: denuncias.count ?? 0,
    publicacionesRetiradas: retiradas.count ?? 0,
  };
}

const BUSINESS_SELECT = "*, category:categories(id, name, slug)";

/**
 * La cola de altas.
 *
 * Ordenada de la más antigua a la más reciente, no al revés: quien lleva más
 * tiempo esperando va primero. Con el orden habitual de "lo último arriba",
 * un alta que nadie revisó el primer día se hunde y no la ve nadie nunca.
 */
export async function getBusinessesForReview(
  status: BusinessStatus,
): Promise<BusinessWithCategory[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("businesses")
    .select(BUSINESS_SELECT)
    .eq("status", status)
    .order("created_at", { ascending: status === "pending" })
    .limit(50);

  return (data ?? []) as unknown as BusinessWithCategory[];
}

export async function getBusinessForReview(
  id: string,
): Promise<BusinessWithCategory | null> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("businesses")
    .select(BUSINESS_SELECT)
    .eq("id", id)
    .maybeSingle();

  return (data as unknown as BusinessWithCategory) ?? null;
}

const REPORT_SELECT = `
  *,
  business:businesses(id, name, slug, status),
  post:posts(id, title, is_hidden, business_id)
`;

export async function getReports(
  status: ReportStatus,
): Promise<ReportWithTarget[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("content_reports")
    .select(REPORT_SELECT)
    .eq("status", status)
    .order("created_at", { ascending: status === "pending" })
    .limit(50);

  return (data ?? []) as unknown as ReportWithTarget[];
}

/**
 * La cola de contenido.
 *
 * Solo publicaciones publicadas: las políticas no dejan a la administración
 * ver borradores, y está bien así. Lo retirado se lista aparte para poder
 * revisar decisiones anteriores.
 */
export async function getPostsForReview(options: {
  businessId?: string;
  onlyHidden?: boolean;
  limit?: number;
}): Promise<PostForReview[]> {
  const supabase = await createClient();

  let query = supabase
    .from("posts")
    .select("*, business:businesses(id, name, slug)")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(options.limit ?? 40);

  if (options.businessId) {
    query = query.eq("business_id", options.businessId);
  }

  if (options.onlyHidden) {
    query = query.eq("is_hidden", true);
  }

  const { data } = await query;

  return (data ?? []) as unknown as PostForReview[];
}

/**
 * El registro, entero o el de un negocio.
 *
 * Al revisar un alta importa saber si ya se decidió antes sobre ella: "esto
 * se rechazó hace un mes por la misma razón" es justo lo que no se puede
 * deducir del estado actual.
 */
export async function getModerationLog(
  limit = 20,
  businessId?: string,
): Promise<ModerationEntry[]> {
  const supabase = await createClient();

  let query = supabase
    .from("moderation_actions")
    .select("*, business:businesses(id, name, slug), post:posts(id, title)")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (businessId) {
    query = query.eq("business_id", businessId);
  }

  const { data } = await query;

  return (data ?? []) as unknown as ModerationEntry[];
}
