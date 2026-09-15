import Image from "next/image";

import { ImageIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import type { Product } from "../types";
import { discountPercent, formatPrice } from "../utils";

/** Tarjeta de producto para el catálogo público y para el panel. */
export function ProductCard({ product }: { product: Product }) {
  const price = formatPrice(product.price);
  const previousPrice = formatPrice(product.previous_price);
  const discount = discountPercent(product.price, product.previous_price);

  return (
    <article className="overflow-hidden rounded-xl border border-border/60">
      <div className="relative aspect-[4/3] bg-muted">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt=""
            fill
            sizes="(max-width: 640px) 50vw, 240px"
            className="object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <ImageIcon className="size-6" aria-hidden />
          </div>
        )}

        {!product.is_available && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-[1px]">
            <Badge variant="secondary">Agotado</Badge>
          </div>
        )}
      </div>

      <div className="grid gap-1 p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm leading-snug font-medium">{product.name}</h3>
          {product.is_featured && (
            <Badge variant="outline" className="shrink-0">
              Destacado
            </Badge>
          )}
        </div>

        {product.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {product.description}
          </p>
        )}

        <div className="mt-1 flex flex-wrap items-baseline gap-2">
          {price ? (
            <span className="font-medium">{price}</span>
          ) : (
            <span className="text-sm text-muted-foreground">
              Precio a consultar
            </span>
          )}

          {previousPrice && (
            <span className="text-sm text-muted-foreground line-through">
              {previousPrice}
            </span>
          )}

          {discount !== null && <Badge variant="secondary">-{discount}%</Badge>}
        </div>
      </div>
    </article>
  );
}
