import Link from "next/link";

import { LayoutGridIcon } from "lucide-react";
import { cn } from "cn";

import { CategoryIcon } from "./category-icon";
import type { Category } from "../types";

/**
 * Las categorías como los iconos de un teléfono: dos filas que se deslizan
 * con el dedo en el móvil y se reparten en una rejilla quieta en cuanto hay
 * sitio. Cada una con su icono en una ficha de papel y el nombre corto
 * debajo («Belleza», no «Belleza y cuidado personal»: el nombre entero está
 * en su pantalla y para el lector de pantalla).
 *
 * Sustituye a las pastillas sueltas (ADR 0037): dieciocho pastillas de
 * texto se leían como una lista de etiquetas, y aquí se buscan con los ojos
 * antes que leyendo. La última ficha lleva siempre a la lista completa.
 *
 * `max` recorta la lista **solo en pantallas anchas**.
 */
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

  // Con pocas fichas (las categorías que tienen negocios, al principio),
  // una sola fila: dos filas de dos parecían una rejilla a medio llenar.
  const unaFila = categories.length + 1 <= 5;

  return (
    <ul
      className={cn(
        // En el móvil, dos filas que se deslizan; la fila no arrastra la
        // página (`min-w-0`, `overscroll-behavior`). `relative` sujeta el
        // texto para lectores de pantalla, que es absoluto: sin un
        // contenedor posicionado se salía del riel y ensanchaba la página
        // (803 px de documento en una pantalla de 390, medido).
        "relative -mx-4 grid min-w-0 [scrollbar-width:none] auto-cols-[4.6rem] grid-flow-col gap-x-2 gap-y-4 overflow-x-auto overscroll-x-contain px-4 pb-1 sm:-mx-6 sm:px-6 [&::-webkit-scrollbar]:hidden",
        unaFila ? "grid-rows-1" : "grid-rows-2",
        "md:mx-0 md:grid-flow-row md:grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] md:grid-rows-none md:overflow-visible md:px-0",
        className,
      )}
    >
      {categories.map((category, i) => (
        <li
          key={category.id}
          className={max !== undefined && i >= max ? "md:hidden" : undefined}
        >
          <Ficha
            href={`/categorias/${category.slug}`}
            nombre={category.name}
            icono={<CategoryIcon name={category.icon} className="size-6" />}
          />
        </li>
      ))}
      <li>
        <Ficha
          href="/categorias"
          nombre="Todas"
          icono={<LayoutGridIcon className="size-6" aria-hidden />}
          todas
        />
      </li>
    </ul>
  );
}

function Ficha({
  href,
  nombre,
  icono,
  todas = false,
}: {
  href: string;
  nombre: string;
  icono: React.ReactNode;
  todas?: boolean;
}) {
  const corto = nombre.split(" y ")[0];

  return (
    <Link
      href={href}
      title={nombre}
      className="pulsable group flex flex-col items-center gap-1.5 text-center outline-none"
    >
      <span
        aria-hidden
        className={cn(
          "flex size-[3.6rem] items-center justify-center rounded-[1.15rem] shadow-tarjeta ring-1 transition-[background-color,rotate] duration-300 ease-muelle ring-inset group-hover:-rotate-6 group-focus-visible:ring-2 group-focus-visible:ring-foreground [&_svg]:stroke-[2.1]",
          todas
            ? "bg-foreground text-background ring-foreground"
            : "bg-card text-card-foreground ring-border group-active:bg-primary",
        )}
      >
        {icono}
      </span>
      <span className="line-clamp-2 text-[0.72rem] leading-tight font-bold">
        <span aria-hidden>{corto}</span>
        <span className="sr-only">{nombre}</span>
      </span>
    </Link>
  );
}
