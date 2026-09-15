import { formatPrice } from "@/features/products/utils";

import type { DiscountType, Promotion } from "./types";

export const DISCOUNT_TYPE_LABEL: Record<DiscountType, string> = {
  percentage: "Porcentaje de descuento",
  fixed: "Cantidad de descuento",
  price: "Precio promocional",
  freebie: "2x1, regalo o cortesía",
  other: "Otra, se explica en el texto",
};

/** Qué pide cada tipo de descuento. Lo mismo que exige el CHECK de la tabla. */
export const DISCOUNT_TYPE_HINT: Record<DiscountType, string> = {
  percentage: "Entre 1 y 99.",
  fixed: "Cuánto se descuenta, en dólares.",
  price: "El precio que se paga con la promoción.",
  freebie: "No lleva cifra: descríbelo en el texto.",
  other: "No lleva cifra: descríbelo en el texto.",
};

/**
 * La etiqueta corta que resume la promoción de un vistazo: "-20%", "Ahora
 * $5.00", "2x1".
 *
 * Devuelve null cuando no hay cifra que enseñar, y entonces la tarjeta se
 * apoya solo en el título. Es el caso de `other`, que existe precisamente
 * para las promociones que no caben en un número.
 */
export function discountBadge(
  promotion: Pick<
    Promotion,
    "discount_type" | "discount_value" | "promo_price"
  >,
): string | null {
  switch (promotion.discount_type) {
    case "percentage":
      return promotion.discount_value === null
        ? null
        : `-${Math.round(promotion.discount_value)}%`;
    case "fixed": {
      const value = formatPrice(promotion.discount_value);
      return value === null ? null : `-${value}`;
    }
    case "price": {
      const value = formatPrice(promotion.promo_price);
      return value === null ? null : `Ahora ${value}`;
    }
    case "freebie":
      return "2x1 o regalo";
    case "other":
      return null;
  }
}
