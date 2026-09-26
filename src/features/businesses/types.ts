import type { Category } from "@/features/categories/types";
import type { Enums, Tables } from "@/types/database";

export type Business = Tables<"businesses">;
export type BusinessHour = Tables<"business_hours">;
export type BusinessMember = Tables<"business_members">;

export type BusinessStatus = Enums<"business_status">;
export type BusinessRole = Enums<"business_role">;

/** Lo que se necesita de la categoría al mostrar un negocio. */
export type BusinessCategory = Pick<Category, "id" | "name" | "slug" | "icon">;

/** Un tramo del horario, lo justo para saber si está abierto. */
export type BusinessHourRange = Pick<
  BusinessHour,
  "weekday" | "opens_at" | "closes_at"
>;

/** Negocio con su categoría resuelta, que es como se muestra casi siempre. */
export type BusinessWithCategory = Business & {
  category: BusinessCategory | null;
  /** Los tramos del horario. Vacío si el negocio no los ha puesto. */
  hours?: BusinessHourRange[];
};

/** Negocio del usuario, con el rol que tiene en él. */
export type MyBusiness = BusinessWithCategory & {
  role: BusinessRole;
};

/**
 * Lo mínimo del negocio para firmar un resultado que no está en su perfil:
 * un producto encontrado en el buscador, una publicación en el Home.
 */
export type BusinessRef = Pick<
  Business,
  "id" | "slug" | "name" | "logo_url" | "is_verified"
>;

/** Negocio con la distancia al punto desde el que se buscó, en metros. */
export type NearbyBusiness = BusinessWithCategory & {
  distanceM: number | null;
};
