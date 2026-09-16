import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SectionTitle } from "@/components/brand/section-title";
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
 * · los negocios de esa categoría,
 * · los productos clasificados en ella, que pueden ser de un negocio de otra
 *   categoría — es justo lo que aporta `product_categories`,
 * · y lo que esos negocios tienen vigente hoy.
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

  const feed = limitPerBusiness(posts, 1).slice(0, 3);
  const vacia = businesses.length === 0 && products.length === 0;

  await recordEvent({ type: "category_view", categoryId: category.id });

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-12">
      <Link
        href="/categorias"
        className="text-sm text-muted-foreground hover:underline"
      >
        ← Categorías
      </Link>

      <div className="mt-5 flex items-center gap-3">
        <span
          aria-hidden
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent"
        >
          <CategoryIcon
            name={category.icon}
            className="size-6 text-marca-brasa"
          />
        </span>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-balance">
            {category.name}
          </h1>
          <p className="text-muted-foreground">En {siteConfig.city.name}.</p>
        </div>
      </div>

      {vacia && (
        <div className="mt-8 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          <p>Todavía no hay nada publicado en {category.name}.</p>
          <p className="mt-2">
            <Link href="/mi-negocio/nuevo" className="underline">
              Registra tu negocio
            </Link>{" "}
            y sé el primero.
          </p>
        </div>
      )}

      {feed.length > 0 && (
        <section className="mt-8">
          <SectionTitle titulo="Hoy" />
          <div className="mt-3 grid gap-4">
            {feed.map((post) => (
              <PostCard key={post.id} post={post} business={post.business} />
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
    </div>
  );
}
