import "server-only";

import { notFound } from "next/navigation";

import { addDays, cityDate, weekdayOf } from "@/lib/datetime";
import {
  publicacionDeMuestra,
  publicacionesDeMuestra,
  publicacionesDeNegocioDeMuestra,
} from "@/lib/muestra/consultas";
import { createClient } from "@/lib/supabase/server";

import { ocurrenciaDeHoy, ocurrenciaDelDia, type Ocurrencia } from "./agenda";
import type { FeedPost, PostType, PostWithPromotion } from "./types";

/**
 * `promotions` tiene DOS claves ajenas hacia `posts`: la simple sobre `id` y
 * la compuesta sobre `(id, type)` que garantiza el tipo. PostgREST no sabe
 * cuál usar y responde `PGRST201` si no se le dice, así que hay que nombrar
 * la relación. Se elige la simple porque es la que declara uno a uno: con la
 * compuesta, el embebido devolvería un array en vez de un objeto.
 */
const PROMOTION_EMBED =
  "promotion:promotions!promotions_post_id_fkey(post_id, discount_type, discount_value, promo_price, conditions, code, stock, created_at, updated_at, post_type)";

const POST_SELECT = `id, business_id, type, title, body, image_url, product_id, starts_at, ends_at, schedule, occurs_on, weekdays, time_start, duration_minutes, status, created_at, updated_at, created_by, product:products(id, name, price, image_url), ${PROMOTION_EMBED}`;

/**
 * Publicaciones de un negocio.
 *
 * Quien consulta determina lo que ve, y lo determina RLS: el público solo
 * recibe las publicadas y vigentes; el equipo recibe también borradores,
 * programadas y caducadas. La consulta es la misma en los dos casos.
 */
export async function getBusinessPosts(
  businessId: string,
): Promise<PostWithPromotion[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("business_id", businessId)
    .order("starts_at", { ascending: false });

  return (data ?? []) as unknown as PostWithPromotion[];
}

/**
 * Publicaciones de un negocio tal como las ve el público, lo mire quien lo
 * mire.
 *
 * `getBusinessPosts` deja que RLS decida, y RLS le enseña a un miembro sus
 * borradores, lo programado, lo caducado y lo retirado, y a la administración
 * todo lo publicado. En el panel eso es lo que se quiere; en el perfil
 * público, no: el dueño que abría su perfil veía un borrador como si lo viera
 * todo el mundo. Encontrado en la revisión del 2026-09-25.
 */
export async function getPublicBusinessPosts(
  businessId: string,
): Promise<PostWithPromotion[]> {
  const muestra = await publicacionesDeNegocioDeMuestra(businessId);
  if (muestra.length > 0) return muestra;

  const supabase = await createClient();
  const now = new Date().toISOString();

  const { data } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("business_id", businessId)
    .eq("status", "published")
    .eq("is_hidden", false)
    .lte("starts_at", now)
    .or(`ends_at.is.null,ends_at.gt.${now}`)
    .order("starts_at", { ascending: false });

  return (data ?? []) as unknown as PostWithPromotion[];
}

export async function requirePost(
  businessId: string,
  postId: string,
): Promise<PostWithPromotion> {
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

  return data as unknown as PostWithPromotion;
}

/**
 * Columnas del feed: lo de siempre más el negocio que publica.
 *
 * `!inner` sobre el negocio hace que la publicación de un negocio no aprobado
 * se excluya, en vez de aparecer con el negocio a null.
 */
const FEED_SELECT = `id, business_id, type, title, body, image_url, product_id, starts_at, ends_at, schedule, occurs_on, weekdays, time_start, duration_minutes, status, created_at, updated_at, created_by, business:businesses!inner(id, slug, name, logo_url, is_verified, whatsapp), product:products(id, name, price, image_url), ${PROMOTION_EMBED}`;

/**
 * Lo que está vigente ahora mismo en la ciudad. Es el Home.
 *
 * Las cuatro condiciones de vigencia se repiten aquí aunque RLS ya las aplique
 * para quien no tiene sesión. No es desconfianza: un miembro de un negocio SÍ
 * puede ver sus borradores, su contenido programado y lo que la plataforma le
 * retiró, y la administración ve todo lo publicado. Ninguno de los dos debe
 * encontrárselo mezclado en un feed público. Es criterio de producto, no
 * seguridad.
 *
 * `is_hidden` faltaba hasta la revisión del 2026-09-25: llegó en la Fase 7,
 * después de esta consulta, y una publicación retirada seguía saliendo en el
 * Home a su dueño y a la administración. Reproducido en SQL con la cuenta del
 * dueño: 0 filas para un visitante, 1 para él.
 */
export async function getLivePosts(options?: {
  limit?: number;
  categoryId?: string;
  /** Solo de este tipo. Sin él, los cuatro. */
  type?: PostType;
}): Promise<FeedPost[]> {
  const supabase = await createClient();
  const now = new Date().toISOString();

  let query = supabase
    .from("posts")
    .select(FEED_SELECT)
    .eq("status", "published")
    .eq("is_hidden", false)
    .eq("business.status", "approved")
    .lte("starts_at", now)
    .or(`ends_at.is.null,ends_at.gt.${now}`)
    .order("starts_at", { ascending: false })
    .limit(options?.limit ?? 12);

  if (options?.categoryId) {
    query = query.eq("business.category_id", options.categoryId);
  }

  if (options?.type) {
    query = query.eq("type", options.type);
  }

  const [{ data }, muestra] = await Promise.all([
    query,
    publicacionesDeMuestra(options),
  ]);
  const posts = (data ?? []) as unknown as FeedPost[];

  // Modo muestra (solo en desarrollo): mezclado y en el mismo orden.
  return muestra.length === 0
    ? posts
    : [...muestra, ...posts]
        .sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at))
        .slice(0, options?.limit ?? 12);
}

/**
 * Una publicación sola, como la ve el público: la de su página propia, la
 * que se comparte (`/negocios/[slug]/[id]`).
 *
 * Las mismas condiciones que el feed, y por lo mismo: el dueño o la
 * administración no deben ver en una página pública un borrador o algo
 * retirado. Null si no existe o ya no está vigente; quien la pinta decide
 * qué decir entonces.
 */
export async function getPublicPost(postId: string): Promise<FeedPost | null> {
  const muestra = await publicacionDeMuestra(postId);
  if (muestra) return muestra;

  const supabase = await createClient();
  const now = new Date().toISOString();

  const { data } = await supabase
    .from("posts")
    .select(FEED_SELECT)
    .eq("id", postId)
    .eq("status", "published")
    .eq("is_hidden", false)
    .eq("business.status", "approved")
    .lte("starts_at", now)
    .or(`ends_at.is.null,ends_at.gt.${now}`)
    .maybeSingle();

  return data as unknown as FeedPost | null;
}

/** Una publicación de la agenda, con la vez concreta en que ocurre. */
export type EnAgenda = FeedPost & { ocurrencia: Ocurrencia };

/**
 * SOLO HOY: lo que ocurre hoy —y, para avisar, lo que ya está anunciado para
 * mañana—. Ver ADR 0030.
 *
 * No es lo que termina hoy (eso era el ADR 0018): una promoción de un mes no
 * es de hoy por mucho que hoy sea su último día. Es lo que el negocio publicó
 * para un día, o para ciertos días de cada semana, y le toca hoy.
 *
 * La base de datos acota con dos consultas —las de un día, por fecha; las
 * semanales, por día de la semana— y la aplicación decide el resto con
 * `ocurrenciaDeHoy`, la misma función que mantiene la cuenta atrás de cada
 * tarjeta. Se pide también ayer: lo de anoche que cruza la medianoche sigue
 * siendo de hoy mientras dure.
 *
 * Las condiciones de vigencia se repiten por lo mismo que en `getLivePosts`:
 * el dueño y la administración no deben ver aquí lo que el público no ve.
 */
export async function getAgenda(now: Date = new Date()): Promise<{
  hoy: EnAgenda[];
  manana: EnAgenda[];
}> {
  const supabase = await createClient();
  const ahora = now.toISOString();
  const hoy = cityDate(now);
  const dias = [addDays(hoy, -1), hoy, addDays(hoy, 1)];

  const vigentes = () =>
    supabase
      .from("posts")
      .select(FEED_SELECT)
      .eq("status", "published")
      .eq("is_hidden", false)
      .eq("business.status", "approved")
      .lte("starts_at", ahora)
      .or(`ends_at.is.null,ends_at.gt.${ahora}`)
      .order("starts_at", { ascending: false })
      .limit(150);

  const [deUnDia, semanales] = await Promise.all([
    vigentes().eq("schedule", "day").in("occurs_on", dias),
    vigentes()
      .eq("schedule", "weekly")
      .overlaps("weekdays", dias.map(weekdayOf)),
  ]);

  const posts = [
    ...(deUnDia.data ?? []),
    ...(semanales.data ?? []),
    ...(await publicacionesDeMuestra()),
  ] as unknown as FeedPost[];

  const deHoy: EnAgenda[] = [];
  for (const post of posts) {
    const ocurrencia = ocurrenciaDeHoy(post, now);
    if (ocurrencia) deHoy.push({ ...post, ocurrencia });
  }

  // Lo que ya sale hoy no se repite mañana: una promoción de todos los días
  // estaría en las dos listas.
  const yaHoy = new Set(deHoy.map((post) => post.id));
  const deManana: EnAgenda[] = [];
  for (const post of posts) {
    if (yaHoy.has(post.id)) continue;
    const ocurrencia = ocurrenciaDelDia(post, dias[2]);
    if (ocurrencia) deManana.push({ ...post, ocurrencia });
  }
  deManana.sort(
    (a, b) => Date.parse(a.ocurrencia.inicio) - Date.parse(b.ocurrencia.inicio),
  );

  return { hoy: deHoy, manana: deManana };
}
