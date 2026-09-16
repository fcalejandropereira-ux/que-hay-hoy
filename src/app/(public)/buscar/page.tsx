import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { SectionTitle } from "@/components/brand/section-title";
import { siteConfig } from "@/config/site";
import { recordEvent } from "@/features/analytics";
import { BusinessCard, searchBusinesses } from "@/features/businesses";
import {
  CategoryIcon,
  getCategories,
  matchCategories,
} from "@/features/categories";
import { SearchForm } from "@/features/discovery";
import { ProductCard, searchProducts } from "@/features/products";

export const metadata: Metadata = {
  title: "Buscar",
  description: `Busca negocios y productos en ${siteConfig.city.name}.`,
};

function readQuery(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? "").trim().slice(0, 120);
}

export default async function BuscarPage(props: PageProps<"/buscar">) {
  const searchParams = await props.searchParams;
  const query = readQuery(searchParams.q);

  if (query.length === 0) {
    return <Buscador query="" />;
  }

  // Las tres consultas son independientes: se lanzan a la vez.
  const [businesses, products, categories] = await Promise.all([
    searchBusinesses(query),
    searchProducts(query),
    getCategories(),
  ]);

  const matchedCategories = matchCategories(categories, query);
  const total = businesses.length + products.length + matchedCategories.length;

  await recordEvent({ type: "search", query });

  return (
    <Buscador query={query}>
      <p className="mt-6 text-sm text-muted-foreground" role="status">
        {total === 0
          ? `Sin resultados para "${query}".`
          : `${total} ${total === 1 ? "resultado" : "resultados"} para "${query}".`}
      </p>

      {matchedCategories.length > 0 && (
        <section className="mt-6">
          <SectionTitle titulo="Categorías" />
          <div className="mt-5 flex flex-wrap gap-2">
            {matchedCategories.map((category) => (
              <Badge key={category.id} asChild variant="outline">
                <Link href={`/categorias/${category.slug}`}>
                  <CategoryIcon name={category.icon} className="size-3" />
                  {category.name}
                </Link>
              </Badge>
            ))}
          </div>
        </section>
      )}

      {businesses.length > 0 && (
        <section className="mt-8">
          <SectionTitle titulo="Negocios" />
          <div className="mt-5 grid gap-3">
            {businesses.map((business) => (
              <BusinessCard key={business.id} business={business} />
            ))}
          </div>
        </section>
      )}

      {products.length > 0 && (
        <section className="mt-8">
          <SectionTitle titulo="Productos" />
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                business={product.business}
              />
            ))}
          </div>
        </section>
      )}

      {total === 0 && (
        <div className="mt-6 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          <p>Prueba con menos palabras o con el nombre del negocio.</p>
          <p className="mt-2">
            <Link href="/negocios" className="underline">
              Ver todos los negocios
            </Link>
          </p>
        </div>
      )}
    </Buscador>
  );
}

function Buscador({
  query,
  children,
}: {
  query: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-12">
      <SectionTitle
        as="h1"
        titulo="Buscar"
        lead={`Negocios y productos de ${siteConfig.city.name}.`}
      />

      <div className="mt-6">
        <SearchForm defaultValue={query} autoFocus={query.length === 0} />
      </div>

      {children}
    </div>
  );
}
