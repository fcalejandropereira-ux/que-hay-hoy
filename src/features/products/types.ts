import type { BusinessRef } from "@/features/businesses/types";
import type { Category } from "@/features/categories/types";
import type { Tables } from "@/types/database";

/** Fila de `public.products`. */
export type Product = Tables<"products">;

/** Categoría tal como se muestra junto a un producto. */
export type ProductCategory = Pick<Category, "id" | "name" | "slug" | "icon">;

/** Producto encontrado fuera del perfil de su negocio: hay que decir de quién es. */
export type ProductWithBusiness = Product & {
  business: BusinessRef | null;
};

/** Producto con las categorías que le ha puesto su negocio. */
export type ProductWithCategories = Product & {
  categories: ProductCategory[];
};
