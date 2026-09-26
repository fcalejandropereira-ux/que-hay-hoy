import type { Promotion } from "../types";
import { PromoCode } from "./promo-code";

/**
 * La letra pequeña de una promoción: condiciones, código y unidades.
 *
 * Va debajo del texto de la publicación, no dentro: el titular lo pone el
 * negocio y esto es lo que hay que leer antes de ir hasta allí.
 */
export function PromotionDetails({ promotion }: { promotion: Promotion }) {
  const hayAlgo =
    promotion.conditions !== null ||
    promotion.code !== null ||
    promotion.stock !== null;

  if (!hayAlgo) return null;

  return (
    <div className="grid gap-2.5 rounded-2xl bg-secondary/60 p-3">
      {promotion.conditions && (
        <p className="text-sm text-muted-foreground">{promotion.conditions}</p>
      )}

      {(promotion.code || promotion.stock !== null) && (
        <div className="flex flex-wrap items-center gap-2">
          {promotion.code && <PromoCode code={promotion.code} />}

          {promotion.stock !== null && (
            <span className="text-sm font-medium">
              {promotion.stock === 0
                ? "Agotada"
                : `Quedan ${promotion.stock} ${promotion.stock === 1 ? "unidad" : "unidades"}`}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
