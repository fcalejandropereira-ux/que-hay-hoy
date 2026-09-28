import { siteConfig } from "@/config/site";

import type {
  BusinessPlan,
  PaymentMethod,
  PlanQuota,
  PlanResource,
  Subscription,
} from "./types";

/** Precio del plan Pro en dólares. Solo se enseña: el cobro es manual. */
export const PRO_MONTHLY_PRICE = 9.99;

export const PLAN_LABEL: Record<BusinessPlan, string> = {
  free: "Gratis",
  pro: "Pro",
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  transfer: "Transferencia",
  cash: "Efectivo",
  other: "Otro",
};

/** Lo que añade Pro, dicho en lo que gana el negocio. */
export const PRO_BENEFITS = [
  "Publicaciones vigentes sin límite.",
  "Promociones sin límite a la vez: de un día, de cada semana y de temporada.",
  "Catálogo sin límite de productos.",
  "Audiencia de 30 y 90 días, día a día y por método de contacto.",
] as const;

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat("es-SV", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

/** En qué punto está un pago: anulado, en curso, por venir o terminado. */
export function subscriptionState(
  sub: Pick<Subscription, "starts_at" | "ends_at" | "voided_at">,
  now = new Date(),
): "anulado" | "en-curso" | "futuro" | "terminado" {
  if (sub.voided_at) return "anulado";
  if (new Date(sub.starts_at) > now) return "futuro";
  if (new Date(sub.ends_at) > now) return "en-curso";
  return "terminado";
}

/** ¿Queda sitio para uno más? */
export function hasRoom(quota: PlanQuota): boolean {
  return quota.limit === null || quota.used < quota.limit;
}

/**
 * El SQLSTATE propio de los límites del plan. Lo lanzan los triggers de
 * `posts` y `products` y las funciones de audiencia; en el HINT va el recurso.
 */
export const PLAN_LIMIT_CODE = "QH402";

const MENSAJE_LIMITE: Record<PlanResource, string> = {
  posts:
    "Llegaste al máximo de publicaciones vigentes del plan Gratis. Archiva una o pásate a Pro.",
  promotions:
    "El plan Gratis admite una promoción vigente a la vez. Archiva la que tienes o pásate a Pro.",
  products:
    "Llegaste al máximo de productos del plan Gratis. Borra alguno o pásate a Pro.",
  audience: "Esta parte de la audiencia es del plan Pro.",
};

export function limitMessage(resource: PlanResource): string {
  return MENSAJE_LIMITE[resource];
}

/**
 * Traduce un error de PostgREST al mensaje de límite, o null si el error no
 * es de límite de plan.
 */
export function planLimitMessage(
  error: { code?: string; hint?: string | null } | null,
): string | null {
  if (error?.code !== PLAN_LIMIT_CODE) return null;
  const recurso = error.hint as PlanResource;
  return MENSAJE_LIMITE[recurso] ?? MENSAJE_LIMITE.posts;
}

/**
 * WhatsApp de la plataforma con el mensaje de renovar ya escrito. Null si la
 * plataforma no tiene WhatsApp configurado: entonces no se pinta el botón.
 */
export function enlaceRenovar(businessName: string): string | null {
  const numero = siteConfig.contact.whatsapp;
  if (!numero) return null;
  const texto = `Hola, quiero renovar el plan Pro para «${businessName}».`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}

export type AvisoDePlan =
  | { tipo: "termina"; fin: string; dias: number }
  | { tipo: "termino"; fin: string; dias: number };

const DIA = 24 * 60 * 60 * 1000;

/**
 * Si toca avisar al negocio en su panel: su Pro termina en siete días o
 * menos, o terminó hace treinta o menos. Son las mismas fechas que el correo
 * (ADR 0029), para que el panel y el buzón digan lo mismo.
 */
export function avisoDePlan(
  plan: BusinessPlan,
  proUntil: string | null,
  ultimoFin: string | null,
  ahora = new Date(),
): AvisoDePlan | null {
  if (plan === "pro" && proUntil) {
    const dias = Math.ceil(
      (new Date(proUntil).getTime() - ahora.getTime()) / DIA,
    );
    return dias <= 7 ? { tipo: "termina", fin: proUntil, dias } : null;
  }

  if (plan === "free" && ultimoFin) {
    const dias = Math.floor(
      (ahora.getTime() - new Date(ultimoFin).getTime()) / DIA,
    );
    return dias >= 0 && dias <= 30
      ? { tipo: "termino", fin: ultimoFin, dias }
      : null;
  }

  return null;
}
