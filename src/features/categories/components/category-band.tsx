import Link from "next/link";

import { CategoryIcon } from "./category-icon";
import type { Category } from "../types";

/**
 * La banda de categorías que desfila bajo la portada.
 *
 * Es el único adorno de la portada que además sirve para algo: cada pastilla
 * es un enlace de verdad. La idea no es decorar, es que la ciudad se vea
 * llena desde el primer segundo, incluso los días en que no hay casi nada
 * publicado.
 *
 * Cómo funciona: se pinta el mismo listado **dos veces** y el conjunto se
 * desplaza un 100 % de su ancho. Cuando la primera copia termina de salir, la
 * segunda está exactamente donde empezó la primera, así que el bucle no tiene
 * costura. La segunda copia lleva `aria-hidden` y `data-copia`: para un lector
 * de pantalla las categorías se anuncian una sola vez, y quien tiene el
 * movimiento desactivado solo ve una (`globals.css` la esconde y convierte la
 * banda en algo que se arrastra con el dedo).
 */
export function CategoryBand({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return null;

  return (
    <div className="marca-marquesina border-y border-border bg-card py-3">
      <Pasada categories={categories} />
      <Pasada categories={categories} copia />
    </div>
  );
}

function Pasada({
  categories,
  copia = false,
}: {
  categories: Category[];
  copia?: boolean;
}) {
  return (
    <ul
      className="marca-desfile gap-2 px-1"
      aria-hidden={copia || undefined}
      data-copia={copia || undefined}
    >
      {categories.map((category) => (
        <li key={category.id}>
          <Link
            href={`/categorias/${category.slug}`}
            tabIndex={copia ? -1 : undefined}
            className="flex items-center gap-2 rounded-4xl border border-border bg-background px-3.5 py-1.5 text-sm whitespace-nowrap transition-colors hover:border-marca-ambar hover:bg-accent"
          >
            <CategoryIcon
              name={category.icon}
              className="size-4 shrink-0 text-marca-brasa"
            />
            {category.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
