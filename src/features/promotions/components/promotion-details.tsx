import { TicketIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import type { Promotion } from "../types";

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
    <div className="mt-1 grid gap-2 rounded-lg border border-border/60 p-3">
      {promotion.conditions && (
        <p className="text-sm text-muted-foreground">{promotion.conditions}</p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {promotion.code && (
          <Badge variant="outline">
            <TicketIcon aria-hidden />
            <span className="font-mono">{promotion.code}</span>
          </Badge>
        )}

        {promotion.stock !== null && (
          <span className="text-sm text-muted-foreground">
            {promotion.stock === 0
              ? "Agotada"
              : `Quedan ${promotion.stock} ${promotion.stock === 1 ? "unidad" : "unidades"}`}
          </span>
        )}
      </div>
    </div>
  );
}
