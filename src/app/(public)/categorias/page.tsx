import type { Metadata } from "next";
import Link from "next/link";

import { cn } from "cn";

import { SectionTitle } from "@/components/brand/section-title";
import { Pantalla } from "@/components/layout/pantalla";
import { siteConfig } from "@/config/site";
import {
  CategoryIcon,
  getCategories,
  getCategoryCounts,
} from "@/features/categories";

export const metadata: Metadata = {
  title: "Categorías",
  description: `Explora los negocios de ${siteConfig.city.name} por categoría.`,
};

/**
 * Las categorías, cada una con su icono sobre la mancha del logo y cuántos
 * negocios tiene. El número no es adorno: dice dónde hay algo que ver antes
 * de entrar a comprobarlo.
 */
export default async function CategoriasPage() {
  const [categories, cuentas] = await Promise.all([
    getCategories(),
    getCategoryCounts(),
  ]);

  // Primero las que tienen negocios; las vacías, al final y apagadas. El
  // orden dentro de cada grupo es el de siempre (`sort` es estable).
  const ordenadas = [...categories].sort(
    (a, b) =>
      Number((cuentas.get(b.id) ?? 0) > 0) -
      Number((cuentas.get(a.id) ?? 0) > 0),
  );

  return (
    <Pantalla className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 sm:pt-12">
      <SectionTitle
        as="h1"
        titulo="Categorías"
        lead={`Qué tipo de negocio buscas en ${siteConfig.city.name}.`}
      />

      <ul className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {ordenadas.map((category, i) => {
          const n = cuentas.get(category.id) ?? 0;
          return (
            <li
              key={category.id}
              className="llega min-w-0"
              style={{ "--i": Math.min(i, 14) } as React.CSSProperties}
            >
              <Link
                href={`/categorias/${category.slug}`}
                className="tarjeta-marca pulsable group flex h-full flex-col gap-4 rounded-[1.6rem] bg-card p-4 text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset sm:p-5"
              >
                <span
                  aria-hidden
                  className={cn(
                    "marca-mancha flex size-14 items-center justify-center transition-transform duration-500 ease-muelle group-hover:-rotate-12",
                    n === 0 && "opacity-60",
                  )}
                >
                  <CategoryIcon
                    name={category.icon}
                    className="size-6 text-marca-tinta"
                  />
                </span>
                <span className="font-display text-[1.05rem] leading-tight font-black sm:text-lg">
                  {category.name}
                </span>
                <span className="mt-auto text-sm font-semibold text-muted-foreground">
                  {n === 0
                    ? "Aún sin negocios"
                    : `${n} ${n === 1 ? "negocio" : "negocios"}`}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Pantalla>
  );
}
