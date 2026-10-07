import Image from "next/image";
import Link from "next/link";

import { ImageIcon, StarIcon } from "lucide-react";
import { cn } from "cn";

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
 *
 * El precio va en la tipografía de los titulares y a buen tamaño: en un
 * catálogo es lo segundo que se mira, justo después de la foto.
 */
export function ProductCard({
  product,
  business,
  className,
}: {
  product: Product & { categories?: ProductCategory[] | null };
  business?: BusinessRef | null;
  className?: string;
}) {
  const price = formatPrice(product.price);
  const previousPrice = formatPrice(product.previous_price);
  const discount = discountPercent(product.price, product.previous_price);
  const categories = product.categories ?? [];

  return (
    <article
      className={cn(
        "tarjeta-marca group flex min-w-0 flex-col overflow-hidden rounded-3xl border border-border bg-card",
        className,
      )}
    >
      <div className="relative aspect-square overflow-hidden bg-secondary">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <ImageIcon className="size-7" aria-hidden />
          </div>
        )}

        {product.is_featured && (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-1 text-[0.7rem] font-semibold backdrop-blur">
            <StarIcon
              className="size-3 fill-marca-ambar text-marca-ambar"
              aria-hidden
            />
            Destacado
          </span>
        )}

        {discount !== null && product.is_available && (
          <span className="etiqueta absolute right-2.5 bottom-2.5">
            -{discount}%
          </span>
        )}

        {!product.is_available && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/75 backdrop-blur-[1px]">
            <Badge variant="secondary" className="h-7 px-3 text-sm">
              Agotado
            </Badge>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
        {business && (
          <Link
            href={`/negocios/${business.slug}`}
            className="truncate text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            {business.name}
          </Link>
        )}

        <h3 className="line-clamp-2 text-sm leading-snug font-bold sm:text-base">
          {product.name}
        </h3>

        {product.description && (
          <p className="line-clamp-2 text-xs text-muted-foreground sm:text-sm">
            {product.description}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-1.5">
          {price ? (
            <span className="font-display text-lg font-black tracking-tight">
              {price}
            </span>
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
        </div>

        {categories.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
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
