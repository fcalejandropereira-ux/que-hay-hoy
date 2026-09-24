import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

import type { PlanStatus, Subscription } from "./types";

/**
 * Plan, límites y uso de un negocio.
 *
 * Lo resuelve `business_plan_status()`, que comprueba en su primera línea que
 * quien pregunta es del equipo o de la administración. Si falla se responde
 * con el plan Gratis y los cupos llenos: enseñar menos de lo que hay es
 * preferible a enseñar más, y quien llega aquí ya pasó por `requireMyBusiness`.
 */
export const getPlanStatus = cache(
  async (businessId: string): Promise<PlanStatus> => {
    const supabase = await createClient();

    const { data } = await supabase.rpc("business_plan_status", {
      p_business_id: businessId,
    });

    const fila = data?.[0];

    if (!fila) {
      return {
        plan: "free",
        proUntil: null,
        posts: { used: 0, limit: 0 },
        promotions: { used: 0, limit: 0 },
        products: { used: 0, limit: 0 },
        audienceDays: 7,
      };
    }

    return {
      plan: fila.plan,
      proUntil: fila.pro_until,
      posts: { used: fila.posts_used, limit: fila.posts_limit },
      promotions: { used: fila.promotions_used, limit: fila.promotions_limit },
      products: { used: fila.products_used, limit: fila.products_limit },
      audienceDays: fila.audience_days_limit,
    };
  },
);

/** Pagos de un negocio, del más reciente al más antiguo. Anulados incluidos. */
export async function getSubscriptions(
  businessId: string,
): Promise<Subscription[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("business_id", businessId)
    .order("starts_at", { ascending: false });

  return data ?? [];
}
