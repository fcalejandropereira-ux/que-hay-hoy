import Link from "next/link";

import { ArrowRightIcon } from "lucide-react";
import { cn } from "cn";

import { CategoryIcon } from "./category-icon";
import type { Category } from "../types";

/**
 * Las categorías en una fila que se desliza con el dedo en el móvil y se
 * reparte en varias líneas en cuanto hay sitio.
 *
 * Sustituye a la banda que desfilaba sola (ADR 0027): era vistosa, pero
 * obligaba a perseguir con el dedo la categoría que uno quería, y el
 * movimiento no decía nada. Ahora cada pastilla está quieta donde se la
 * espera.
 *
 * `max` recorta la lista **solo en pantallas anchas**, donde las dieciocho
 * ocupaban cuatro filas; en el móvil la fila se desliza y caben todas. La
 * última pastilla lleva siempre a la lista completa.
 */
const PASTILLA =
  "flex h-11 items-center gap-2 rounded-full border border-border bg-card py-1.5 pr-4 pl-1.5 text-sm font-semibold whitespace-nowrap transition-colors hover:border-marca-ambar hover:bg-accent";

export function CategoryRail({
  categories,
  max,
  className,
}: {
  categories: Category[];
  max?: number;
  className?: string;
}) {
  if (categories.length === 0) return null;

  return (
    <ul
      className={cn(
        "riel [--riel-ancho:max-content] [--riel-margen:1rem] sm:[--riel-margen:1.5rem] md:mx-0 md:flex md:flex-wrap md:gap-2.5 md:overflow-visible md:px-0",
        className,
      )}
    >
      {categories.map((category, i) => (
        <li
          key={category.id}
          className={max !== undefined && i >= max ? "md:hidden" : undefined}
        >
          <Link href={`/categorias/${category.slug}`} className={PASTILLA}>
            <span
              aria-hidden
              className="flex size-8 items-center justify-center rounded-full bg-accent"
            >
              <CategoryIcon
                name={category.icon}
                className="size-4 text-marca-brasa"
              />
            </span>
            {category.name}
          </Link>
        </li>
      ))}
      <li>
        <Link
          href="/categorias"
          className={cn(PASTILLA, "bg-secondary pr-4 pl-4")}
        >
          Todas las categorías
          <ArrowRightIcon className="size-4" aria-hidden />
        </Link>
      </li>
    </ul>
  );
}
