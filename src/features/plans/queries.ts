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

/**
 * Cuándo termina el último periodo pagado, haya vencido o no. Null si nunca
 * fue Pro. Es lo que necesita el aviso del panel para decir «tu Pro terminó
 * el…», que `business_plan_status` no da porque solo mira el plan en vigor.
 */
export async function getLastPaidEnd(
  businessId: string,
): Promise<string | null> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("subscriptions")
    .select("ends_at")
    .eq("business_id", businessId)
    .is("voided_at", null)
    .order("ends_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return data?.ends_at ?? null;
}

export type ProPorVencer = {
  businessId: string;
  businessName: string;
  whatsapp: string | null;
  endsAt: string;
  /** Ya terminó (true) o está por terminar (false). */
  termino: boolean;
  /** Días que faltan, o que pasaron si ya terminó. */
  dias: number;
};

/**
 * Para la administración: los Pro que terminan en los próximos 14 días o
 * terminaron en los últimos 14, del que vence antes al que vence después.
 *
 * Cuenta el final del último periodo de cada negocio, así que uno que ya
 * renovó no aparece. Lo filtra RLS: solo la administración ve los pagos de
 * todos.
 */
export async function getProPorVencer(): Promise<ProPorVencer[]> {
  const supabase = await createClient();
  const dia = 24 * 60 * 60 * 1000;
  const desde = new Date(Date.now() - 14 * dia);
  const hasta = new Date(Date.now() + 14 * dia);

  const { data } = await supabase
    .from("subscriptions")
    .select("business_id, ends_at, business:businesses(name, whatsapp)")
    .is("voided_at", null)
    .gte("ends_at", desde.toISOString());

  const ultimo = new Map<string, ProPorVencer>();
  for (const fila of data ?? []) {
    const actual = ultimo.get(fila.business_id);
    if (actual && actual.endsAt >= fila.ends_at) continue;
    ultimo.set(fila.business_id, {
      businessId: fila.business_id,
      businessName: fila.business?.name ?? "Negocio",
      whatsapp: fila.business?.whatsapp ?? null,
      endsAt: fila.ends_at,
      termino: false,
      dias: 0,
    });
  }

  const ahora = Date.now();
  return [...ultimo.values()]
    .filter((pro) => new Date(pro.endsAt) <= hasta)
    .sort((a, b) => a.endsAt.localeCompare(b.endsAt))
    .map((pro) => {
      const ms = new Date(pro.endsAt).getTime() - ahora;
      return ms <= 0
        ? { ...pro, termino: true, dias: Math.floor(-ms / dia) }
        : { ...pro, termino: false, dias: Math.ceil(ms / dia) };
    });
}

export type FreePlanLimits = {
  posts: number;
  promotions: number;
  products: number;
  audienceDays: number;
};

/**
 * Los límites del plan Gratis, para la página pública de planes.
 *
 * Los da `free_plan_limits()`, que lee `private.plan_limit()`: el mismo sitio
 * de donde los toman los triggers, así que la página no puede prometer un
 * cupo que luego el trigger niegue (ADR 0025 y 0033). Si la consulta falla
 * devuelve null y la página habla de los límites sin cifras.
 */
export const getFreePlanLimits = cache(
  async (): Promise<FreePlanLimits | null> => {
    const supabase = await createClient();
    const { data } = await supabase.rpc("free_plan_limits");
    const fila = data?.[0];

    return fila
      ? {
          posts: fila.posts,
          promotions: fila.promotions,
          products: fila.products,
          audienceDays: fila.audience_days,
        }
      : null;
  },
);
