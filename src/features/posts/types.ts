import type { Product } from "@/features/products/types";
import type { Enums, Tables } from "@/types/database";

export type Post = Tables<"posts">;
export type PostType = Enums<"post_type">;
export type PostStatus = Enums<"post_status">;

/** Publicación con el producto que destaca, cuando es de ese tipo. */
export type PostWithProduct = Post & {
  product: Pick<Product, "id" | "name" | "price" | "image_url"> | null;
};
