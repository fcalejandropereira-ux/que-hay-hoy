import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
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
          <h2 className="text-sm font-medium">Categorías</h2>
          <div className="mt-3 flex flex-wrap gap-2">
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
          <h2 className="text-sm font-medium">Negocios</h2>
          <div className="mt-3 grid gap-3">
            {businesses.map((business) => (
              <BusinessCard key={business.id} business={business} />
            ))}
          </div>
        </section>
      )}

      {products.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-medium">Productos</h2>
          <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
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
        <div className="mt-6 rounded-xl border border-dashed border-border/60 p-8 text-center text-sm text-muted-foreground">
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
      <h1 className="text-3xl font-semibold tracking-tight">Buscar</h1>
      <p className="mt-1 text-muted-foreground">
        Negocios y productos de {siteConfig.city.name}.
      </p>

      <div className="mt-6">
        <SearchForm defaultValue={query} autoFocus={query.length === 0} />
      </div>

      {children}
    </div>
  );
}
