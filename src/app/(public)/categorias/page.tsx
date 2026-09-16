import type { Metadata } from "next";
import Link from "next/link";

import { SectionTitle } from "@/components/brand/section-title";
import { siteConfig } from "@/config/site";
import { CategoryIcon, getCategories } from "@/features/categories";

export const metadata: Metadata = {
  title: "Categorías",
  description: `Explora los negocios de ${siteConfig.city.name} por categoría.`,
};

export default async function CategoriasPage() {
  const categories = await getCategories();

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-12">
      <SectionTitle
        as="h1"
        titulo="Categorías"
        lead={`Qué tipo de negocio buscas en ${siteConfig.city.name}.`}
      />

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/categorias/${category.slug}`}
            className="tarjeta-marca flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
          >
            <span
              aria-hidden
              className="flex size-10 items-center justify-center rounded-full bg-accent"
            >
              <CategoryIcon
                name={category.icon}
                className="size-5 text-marca-brasa"
              />
            </span>
            <span className="text-sm font-bold">{category.name}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
