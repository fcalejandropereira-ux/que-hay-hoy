import Image from "next/image";
import Link from "next/link";

import { ImageIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { BusinessRef } from "@/features/businesses/types";

import type { Product, ProductCategory } from "../types";
import { discountPercent, formatPrice } from "../utils";

/**
 * Tarjeta de producto.
 *
 * La misma en el panel, en el catálogo del perfil y en los resultados de
 * búsqueda. Lo que cambia es el contexto que se le pasa: fuera del perfil de
 * su negocio hace falta decir de quién es el producto, y en una categoría
 * conviene ver cómo está clasificado.
 */
export function ProductCard({
  product,
  business,
}: {
  product: Product & { categories?: ProductCategory[] | null };
  business?: BusinessRef | null;
}) {
  const price = formatPrice(product.price);
  const previousPrice = formatPrice(product.previous_price);
  const discount = discountPercent(product.price, product.previous_price);
  const categories = product.categories ?? [];

  return (
    <article className="tarjeta-marca overflow-hidden rounded-xl border border-border bg-card">
      <div className="relative aspect-[4/3] bg-secondary">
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
          <h3 className="text-sm leading-snug font-bold">{product.name}</h3>
          {product.is_featured && (
            <Badge variant="outline" className="shrink-0">
              Destacado
            </Badge>
          )}
        </div>

        {business && (
          <Link
            href={`/negocios/${business.slug}`}
            className="truncate text-xs text-muted-foreground hover:text-foreground"
          >
            {business.name}
          </Link>
        )}

        {product.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {product.description}
          </p>
        )}

        <div className="mt-1 flex flex-wrap items-baseline gap-2">
          {price ? (
            <span className="text-base font-extrabold">{price}</span>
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

          {discount !== null && <Badge variant="marca">-{discount}%</Badge>}
        </div>

        {categories.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {categories.map((category) => (
              <Badge key={category.id} asChild variant="outline">
                <Link href={`/categorias/${category.slug}`}>
                  {category.name}
                </Link>
              </Badge>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
