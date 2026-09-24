import type { Enums, Tables } from "@/types/database";

export type BusinessPlan = Enums<"business_plan">;
export type PaymentMethod = Enums<"payment_method">;
export type Subscription = Tables<"subscriptions">;

/** Un límite con su uso. `limit` null significa sin límite. */
export type PlanQuota = { used: number; limit: number | null };

/**
 * El plan de un negocio con sus límites y lo que lleva usado.
 *
 * Los números no están escritos en la aplicación: vienen de
 * `private.plan_limit()`, la misma función que aplican los triggers, así que
 * lo que se enseña y lo que se impide no pueden divergir.
 */
export type PlanStatus = {
  plan: BusinessPlan;
  /** Hasta cuándo dura el Pro pagado. Null en el plan Gratis. */
  proUntil: string | null;
  posts: PlanQuota;
  promotions: PlanQuota;
  products: PlanQuota;
  /** Días de audiencia que se pueden mirar. Null: todos los periodos. */
  audienceDays: number | null;
};

/** Qué límite se agotó, tal como llega en el HINT del error QH402. */
export type PlanResource = "posts" | "promotions" | "products" | "audience";
