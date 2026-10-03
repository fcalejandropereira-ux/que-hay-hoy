import type { BusinessRef } from "@/features/businesses/types";
import type { Product } from "@/features/products/types";
import type { Promotion } from "@/features/promotions/types";
import type { Enums, Tables } from "@/types/database";

export type Post = Tables<"posts">;
export type PostType = Enums<"post_type">;
export type PostStatus = Enums<"post_status">;
/** Cómo ocurre: varios días, un día o cada semana (ADR 0030). */
export type PostSchedule = Enums<"post_schedule">;

/** Publicación con el producto que destaca, cuando es de ese tipo. */
export type PostWithProduct = Post & {
  product: Pick<Product, "id" | "name" | "price" | "image_url"> | null;
};

/** Publicación en un feed: fuera del perfil hay que decir de quién es. */
export type PostWithBusiness = PostWithProduct & {
  /** Con su WhatsApp, para «Preguntar por WhatsApp» desde la tarjeta. */
  business: (BusinessRef & { whatsapp: string | null }) | null;
};

/**
 * Publicación con los datos propios de su promoción, cuando es de ese tipo.
 *
 * Es null para los otros tres tipos, y también para una promoción a la que
 * todavía no se le han puesto condiciones.
 *
 * Cada tipo describe exactamente lo que trae su consulta: el del perfil y el
 * panel no incluye el negocio porque ya se sabe cuál es, y el del feed sí.
 * Mezclarlos haría que `post.business` compilara en sitios donde siempre es
 * undefined.
 */
export type PostWithPromotion = PostWithProduct & {
  promotion: Promotion | null;
};

/** Lo que trae el feed: producto, negocio y promoción. */
export type FeedPost = PostWithBusiness & {
  promotion: Promotion | null;
};
