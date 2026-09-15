import type { Category } from "@/features/categories/types";
import type { Enums, Tables } from "@/types/database";

export type Business = Tables<"businesses">;
export type BusinessHour = Tables<"business_hours">;
export type BusinessMember = Tables<"business_members">;

export type BusinessStatus = Enums<"business_status">;
export type BusinessRole = Enums<"business_role">;

/** Lo que se necesita de la categoría al mostrar un negocio. */
export type BusinessCategory = Pick<Category, "id" | "name" | "slug" | "icon">;

/** Negocio con su categoría resuelta, que es como se muestra casi siempre. */
export type BusinessWithCategory = Business & {
  category: BusinessCategory | null;
};

/** Negocio del usuario, con el rol que tiene en él. */
export type MyBusiness = BusinessWithCategory & {
  role: BusinessRole;
};
