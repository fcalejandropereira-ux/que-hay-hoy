import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SectionTitle } from "@/components/brand/section-title";
import { Pantalla } from "@/components/layout/pantalla";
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
    <Pantalla className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
      <header className="flex items-center gap-4 sm:gap-6">
        <span
          aria-hidden
          className="marca-mancha flex size-20 shrink-0 -rotate-6 items-center justify-center shadow-tarjeta sm:size-28"
        >
          <CategoryIcon
            name={category.icon}
            className="size-9 text-marca-tinta sm:size-12"
          />
        </span>
        <div className="min-w-0">
          {/* El tamaño sigue al ancho de la pantalla: «Entretenimiento» es una
              sola palabra y a 2,2 rem no cabía junto al icono en un móvil de
              360 px (la página entera se desplazaba de lado). Y si un día
              llega un nombre aún más largo, se parte antes que desbordar. */}
          <h1
            data-titulo={category.name}
            className="text-[clamp(1.5rem,8.1vw,2.2rem)] leading-[0.95] font-black tracking-[-0.035em] wrap-anywhere sm:text-6xl"
          >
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
        <div className="mt-8 rounded-[1.75rem] border-2 border-dashed border-border px-6 py-12 text-center">
          <p className="text-pretty text-muted-foreground">
            Todavía no hay nada publicado en {category.name}.
          </p>
          <Link
            href="/mi-negocio/nuevo"
            className="pulsable mt-5 inline-flex h-11 items-center rounded-full bg-primary px-5 font-extrabold text-primary-foreground"
          >
            ¿Tienes uno? Regístralo y sé el primero
          </Link>
        </div>
      )}

      {feed.length > 0 && (
        <section className="mt-10">
          <SectionTitle titulo="Hoy" lead="Lo que tienen vigente ahora." />
          <div className="riel riel-rejilla relative mt-5 [--riel-ancho:min(84%,20rem)] sm:[--riel-margen:1.5rem]">
            {feed.map((post) => (
              <PostCard key={post.id} post={post} business={post.business} />
            ))}
          </div>
        </section>
      )}

      {businesses.length > 0 && (
        <section className="mt-10">
          <SectionTitle titulo="Negocios" />
          <div className="mt-5 grid gap-2.5 sm:hidden">
            {businesses.map((business) => (
              <BusinessCard key={business.id} business={business} />
            ))}
          </div>
          <div className="mt-5 hidden gap-5 sm:grid sm:grid-cols-2 lg:grid-cols-3">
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
        <section className="mt-10">
          <SectionTitle
            titulo="Productos"
            lead="De estos negocios y de otros que también los venden."
          />
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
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
    </Pantalla>
  );
}
