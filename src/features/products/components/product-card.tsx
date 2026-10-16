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
        "tarjeta-marca group flex min-w-0 flex-col overflow-hidden rounded-[1.4rem] bg-card text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset",
        className,
      )}
    >
      <div className="relative m-1.5 mb-0 aspect-square overflow-hidden rounded-[1.05rem] bg-secondary">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px"
            className="object-cover transition-transform duration-700 ease-salida group-hover:scale-[1.05] motion-reduce:transition-none"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <ImageIcon className="size-7" aria-hidden />
          </div>
        )}

        {product.is_featured && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-marca-papel/90 px-2 py-1 text-[0.7rem] font-extrabold text-marca-tinta backdrop-blur">
            <StarIcon
              className="size-3 fill-marca-ambar text-marca-ambar"
              aria-hidden
            />
            Destacado
          </span>
        )}

        {discount !== null && product.is_available && (
          <span className="etiqueta absolute right-2 bottom-2">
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

      <div className="flex flex-1 flex-col gap-0.5 p-3 sm:p-3.5">
        {business && (
          <Link
            href={`/negocios/${business.slug}`}
            transitionTypes={["avanza"]}
            className="truncate text-xs font-bold text-muted-foreground hover:text-foreground"
          >
            {business.name}
          </Link>
        )}

        <h3 className="line-clamp-2 text-[0.95rem] leading-snug font-extrabold sm:text-base">
          {product.name}
        </h3>

        {product.description && (
          <p className="line-clamp-2 text-xs text-muted-foreground sm:text-sm">
            {product.description}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-1.5">
          {price ? (
            <span className="font-display text-xl font-black tracking-tight tabular-nums">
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
