import type { Metadata } from "next";
import Link from "next/link";

import { SectionTitle } from "@/components/brand/section-title";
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

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <SectionTitle
        as="h1"
        titulo="Categorías"
        lead={`Qué tipo de negocio buscas en ${siteConfig.city.name}.`}
      />

      <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {categories.map((category) => {
          const n = cuentas.get(category.id) ?? 0;
          return (
            <Link
              key={category.id}
              href={`/categorias/${category.slug}`}
              className="tarjeta-marca group flex flex-col gap-4 rounded-3xl border border-border bg-card p-4 sm:p-5"
            >
              <span
                aria-hidden
                className="marca-mancha flex size-14 items-center justify-center transition-transform duration-300 group-hover:-rotate-6 motion-reduce:transition-none"
              >
                <CategoryIcon
                  name={category.icon}
                  className="size-6 text-marca-tinta"
                />
              </span>
              <span className="font-display text-base leading-tight font-extrabold sm:text-lg">
                {category.name}
              </span>
              <span className="mt-auto text-sm text-muted-foreground">
                {n === 0
                  ? "Aún sin negocios"
                  : `${n} ${n === 1 ? "negocio" : "negocios"}`}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
