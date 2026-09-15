import type { Metadata } from "next";
import Link from "next/link";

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
      <h1 className="text-3xl font-semibold tracking-tight">Categorías</h1>
      <p className="mt-1 text-muted-foreground">
        Qué tipo de negocio buscas en {siteConfig.city.name}.
      </p>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/categorias/${category.slug}`}
            className="flex flex-col gap-2 rounded-xl border border-border/60 p-4 transition-colors hover:bg-muted/40"
          >
            <CategoryIcon
              name={category.icon}
              className="size-5 text-muted-foreground"
            />
            <span className="text-sm font-medium">{category.name}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
