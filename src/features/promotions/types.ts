import type { Enums, Tables } from "@/types/database";

/**
 * Fila de `public.promotions`.
 *
 * Es una tabla satélite de `posts`: nunca existe sola. Los campos comunes —
 * título, texto, imagen, vigencia, estado — viven en la publicación.
 */
export type Promotion = Tables<"promotions">;

export type DiscountType = Enums<"discount_type">;
