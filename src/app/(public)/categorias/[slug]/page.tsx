import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ArrowLeftIcon } from "lucide-react";

import { SectionTitle } from "@/components/brand/section-title";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { recordEvent } from "@/features/analytics";
import { BusinessCard, getApprovedBusinesses } from "@/features/businesses";
import { CategoryIcon, getCategoryBySlug } from "@/features/categories";
import { PostCard, getLivePosts, limitPerBusiness } from "@/features/posts";
import { ProductCard, getProductsByCategory } from "@/features/products";

export async function generateMetadata(
  props: PageProps<"/categorias/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const category = await getCategoryBySlug(slug);

  if (!category) return { title: "Categoría no encontrada" };

  return {
    title: category.name,
    description: `${category.name} en ${siteConfig.city.name}.`,
  };
}

/**
 * Una categoría reúne tres cosas distintas y por eso no es un simple listado:
 *
 * · lo que sus negocios tienen vigente hoy,
 * · los negocios de esa categoría,
 * · y los productos clasificados en ella, que pueden ser de un negocio de
 *   otra categoría — es justo lo que aporta `product_categories`.
 */
export default async function CategoriaPage(
  props: PageProps<"/categorias/[slug]">,
) {
  const { slug } = await props.params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const [businesses, products, posts] = await Promise.all([
    getApprovedBusinesses({ categoryId: category.id }),
    getProductsByCategory(category.id),
    getLivePosts({ limit: 12, categoryId: category.id }),
  ]);

  const feed = limitPerBusiness(posts, 1).slice(0, 6);
  const vacia = businesses.length === 0 && products.length === 0;

  await recordEvent({ type: "category_view", categoryId: category.id });

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        href="/categorias"
        className="-ml-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden />
        Categorías
      </Link>

      <header className="mt-6 flex items-center gap-5">
        <span
          aria-hidden
          className="marca-mancha flex size-20 shrink-0 -rotate-6 items-center justify-center sm:size-24"
        >
          <CategoryIcon
            name={category.icon}
            className="size-9 text-marca-tinta sm:size-10"
          />
        </span>
        <div className="min-w-0">
          <h1 className="text-4xl leading-[1.02] font-black tracking-tight text-balance sm:text-5xl">
            {category.name}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {businesses.length === 0
              ? `En ${siteConfig.city.name}.`
              : `${businesses.length} ${businesses.length === 1 ? "negocio" : "negocios"} en ${siteConfig.city.name}.`}
          </p>
        </div>
      </header>

      {vacia && (
        <div className="mt-10 rounded-3xl border border-dashed border-border px-6 py-12 text-center">
          <p className="text-pretty text-muted-foreground">
            Todavía no hay nada publicado en {category.name}.
          </p>
          <Button asChild className="mt-5">
            <Link href="/mi-negocio/nuevo">
              ¿Tienes uno? Regístralo y sé el primero
            </Link>
          </Button>
        </div>
      )}

      {feed.length > 0 && (
        <section className="mt-12">
          <SectionTitle titulo="Hoy" lead="Lo que tienen vigente ahora." />
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {feed.map((post) => (
              <PostCard key={post.id} post={post} business={post.business} />
            ))}
          </div>
        </section>
      )}

      {businesses.length > 0 && (
        <section className="mt-12">
          <SectionTitle titulo="Negocios" />
          <div className="mt-6 grid gap-3 sm:hidden">
            {businesses.map((business) => (
              <BusinessCard key={business.id} business={business} />
            ))}
          </div>
          <div className="mt-6 hidden gap-5 sm:grid sm:grid-cols-2 lg:grid-cols-3">
            {businesses.map((business) => (
              <BusinessCard
                key={business.id}
                business={business}
                variante="tarjeta"
              />
            ))}
          </div>
        </section>
      )}

      {products.length > 0 && (
        <section className="mt-12">
          <SectionTitle
            titulo="Productos"
            lead="De estos negocios y de otros que también los venden."
          />
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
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
    </div>
  );
}
