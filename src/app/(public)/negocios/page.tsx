import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { siteConfig } from "@/config/site";
import { BusinessCard, getApprovedBusinesses } from "@/features/businesses";
import { getCategories } from "@/features/categories";

export const metadata: Metadata = {
  title: "Negocios",
  description: `Negocios de ${siteConfig.city.name} publicados en ${siteConfig.name}.`,
};

/**
 * Directorio de negocios publicados.
 *
 * Es deliberadamente sencillo: un listado y un filtro por categoría. La
 * experiencia real de descubrimiento (búsqueda, cercanía, recomendaciones)
 * llega en la Fase 4; esto existe para que los perfiles públicos sean
 * alcanzables desde ya.
 */
export default async function NegociosPage(props: PageProps<"/negocios">) {
  const searchParams = await props.searchParams;
  const categoriaSlug = Array.isArray(searchParams.categoria)
    ? searchParams.categoria[0]
    : searchParams.categoria;

  const categories = await getCategories();
  const categoriaActiva = categories.find((c) => c.slug === categoriaSlug);

  const businesses = await getApprovedBusinesses({
    categoryId: categoriaActiva?.id,
  });

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Negocios</h1>
      <p className="mt-1 text-muted-foreground">
        Lo que hay en {siteConfig.city.name}.
      </p>

      <nav aria-label="Categorías" className="mt-6 flex flex-wrap gap-2">
        <Badge asChild variant={categoriaActiva ? "outline" : "default"}>
          <Link href="/negocios">Todas</Link>
        </Badge>

        {categories.map((category) => (
          <Badge
            key={category.id}
            asChild
            variant={
              categoriaActiva?.id === category.id ? "default" : "outline"
            }
          >
            <Link href={`/negocios?categoria=${category.slug}`}>
              {category.name}
            </Link>
          </Badge>
        ))}
      </nav>

      <div className="mt-8 grid gap-3">
        {businesses.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            {categoriaActiva
              ? `Todavía no hay negocios publicados en ${categoriaActiva.name}.`
              : "Todavía no hay negocios publicados."}
          </p>
        ) : (
          businesses.map((business) => (
            <BusinessCard key={business.id} business={business} />
          ))
        )}
      </div>
    </div>
  );
}
