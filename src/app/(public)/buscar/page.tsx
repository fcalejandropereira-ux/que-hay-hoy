import type { Metadata } from "next";
import Link from "next/link";

import { MessageCircleIcon, SearchIcon, StoreIcon } from "lucide-react";
import { cn } from "cn";

import { SectionTitle } from "@/components/brand/section-title";
import { SeeAllLink } from "@/components/brand/see-all-link";
import { claseAtajo } from "@/components/brand/atajo";
import { Pantalla } from "@/components/layout/pantalla";
import { siteConfig } from "@/config/site";
import { recordEvent } from "@/features/analytics";
import { BusinessCard, searchBusinesses } from "@/features/businesses";
import {
  CategoryIcon,
  CategoryRail,
  getCategories,
  getCategoryCounts,
  matchCategories,
  type Category,
} from "@/features/categories";
import { SearchForm } from "@/features/discovery";
import { ProductCard, searchProducts } from "@/features/products";

export const metadata: Metadata = {
  title: "Buscar",
  description: `Busca negocios y productos en ${siteConfig.city.name}.`,
};

/** Ideas para quien llega sin saber qué escribir. Son búsquedas reales. */
const SUGERENCIAS = ["café", "pizza", "pupusas", "farmacia", "ferretería"];

function readQuery(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? "").trim().slice(0, 120);
}

export default async function BuscarPage(props: PageProps<"/buscar">) {
  const searchParams = await props.searchParams;
  const query = readQuery(searchParams.q);

  if (query.length === 0) {
    const [categories, cuentas] = await Promise.all([
      getCategories(),
      getCategoryCounts(),
    ]);
    return (
      <Buscador query="">
        <Sugerencias categories={conNegocios(categories, cuentas)} />
      </Buscador>
    );
  }

  // Las cuatro consultas son independientes: se lanzan a la vez.
  const [businesses, products, categories, cuentas] = await Promise.all([
    searchBusinesses(query),
    searchProducts(query),
    getCategories(),
    getCategoryCounts(),
  ]);

  const matchedCategories = matchCategories(categories, query);
  const total = businesses.length + products.length + matchedCategories.length;

  await recordEvent({ type: "search", query });

  return (
    <Buscador query={query}>
      <p className="mt-5 text-muted-foreground" role="status">
        {total === 0 ? (
          <>Sin resultados para «{query}».</>
        ) : (
          <>
            <span className="font-semibold text-foreground">{total}</span>{" "}
            {total === 1 ? "resultado" : "resultados"} para «{query}».
          </>
        )}
      </p>

      {matchedCategories.length > 0 && (
        <section className="mt-8">
          <SectionTitle titulo="Categorías" />
          <div className="mt-4 flex flex-wrap gap-2">
            {matchedCategories.map((category) => (
              <Link
                key={category.id}
                href={`/categorias/${category.slug}`}
                className={cn(claseAtajo, "h-11 pl-1.5")}
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-accent">
                  <CategoryIcon name={category.icon} className="size-4" />
                </span>
                {category.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {businesses.length > 0 && (
        <section className="mt-12">
          <SectionTitle titulo="Negocios" />
          <div className="mt-4 grid gap-2.5 md:grid-cols-2">
            {businesses.map((business) => (
              <BusinessCard key={business.id} business={business} />
            ))}
          </div>
        </section>
      )}

      {products.length > 0 && (
        <section className="mt-12">
          <SectionTitle titulo="Productos" />
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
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
        <div className="mt-8 rounded-[1.75rem] border-2 border-dashed border-border px-5 py-8 sm:px-8">
          <p className="font-semibold">
            Prueba con menos palabras o con el nombre del negocio.
          </p>
          <Sugerencias categories={conNegocios(categories, cuentas)} />
          <SeeAllLink href="/negocios" className="mt-6 -ml-3">
            Ver todos los negocios
          </SeeAllLink>
        </div>
      )}

      {total === 0 && <Recomiendanos query={query} />}
    </Buscador>
  );
}

/**
 * Las categorías que se proponen para explorar: solo las que tienen algún
 * negocio. Quien no encontró lo que buscaba no necesita, además, una
 * categoría vacía. (Las que **coinciden** con lo escrito salen todas: si
 * alguien busca «farmacia», decirle que la categoría existe es la respuesta.)
 */
function conNegocios(
  categories: Category[],
  cuentas: Map<string, number>,
): Category[] {
  return categories.filter((category) => (cuentas.get(category.id) ?? 0) > 0);
}

function Buscador({
  query,
  children,
}: {
  query: string;
  children?: React.ReactNode;
}) {
  return (
    <Pantalla className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 sm:pt-12">
      <SectionTitle
        as="h1"
        titulo="Buscar"
        lead={`Negocios y productos de ${siteConfig.city.name}.`}
      />

      <SearchForm
        grande
        defaultValue={query}
        autoFocus={query.length === 0}
        className="mt-6 max-w-2xl"
      />

      {children}
    </Pantalla>
  );
}

/**
 * Una búsqueda sin resultados es un negocio que falta. Quien la hizo
 * seguramente conoce uno: se le pide que lo diga, por WhatsApp a la
 * plataforma y con el mensaje ya escrito. Y si el que falta es el suyo, a
 * registrarlo.
 */
function Recomiendanos({ query }: { query: string }) {
  const whatsapp = siteConfig.contact.whatsapp;
  const recomendar = whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(
        `Hola, busqué «${query}» en ${siteConfig.shortName} y no salió nada. Les recomiendo este lugar: `,
      )}`
    : null;

  return (
    <div className="mt-5 grid gap-4 rounded-[1.75rem] bg-primary px-5 py-7 text-primary-foreground sm:grid-cols-[1fr_auto] sm:items-center sm:px-8">
      <div>
        <p className="font-display text-xl font-extrabold text-balance">
          ¿Conoces un lugar que debería salir aquí?
        </p>
        <p className="mt-1 text-pretty opacity-80">
          Dinos cuál y lo invitamos. Es gratis para el negocio.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {recomendar && (
          <a
            href={recomendar}
            target="_blank"
            rel="noopener noreferrer"
            className="pulsable inline-flex h-11 items-center gap-2 rounded-full bg-marca-tinta px-5 text-sm font-extrabold text-marca-papel"
          >
            <MessageCircleIcon className="size-4" aria-hidden />
            Recomiéndanos un lugar
          </a>
        )}
        <Link
          href="/para-negocios"
          className="pulsable inline-flex h-11 items-center gap-2 rounded-full bg-marca-papel/70 px-5 text-sm font-extrabold text-marca-tinta"
        >
          <StoreIcon className="size-4" aria-hidden />
          Es mi negocio
        </Link>
      </div>
    </div>
  );
}

function Sugerencias({ categories }: { categories: Category[] }) {
  return (
    // `min-w-0`: dentro de una rejilla, la fila de categorías ensanchaba la
    // página entera hasta 3750 px en un móvil (medido).
    <div className="mt-8 grid gap-8">
      <div className="min-w-0">
        <h2 className="sello text-muted-foreground">Prueba con</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {SUGERENCIAS.map((sugerencia) => (
            <Link
              key={sugerencia}
              href={`/buscar?q=${encodeURIComponent(sugerencia)}`}
              className={claseAtajo}
            >
              <SearchIcon
                className="size-3.5 text-muted-foreground"
                aria-hidden
              />
              {sugerencia}
            </Link>
          ))}
        </div>
      </div>

      {categories.length > 0 && (
        <div className="min-w-0">
          <h2 className="sello mb-4 text-muted-foreground">
            O explora por categoría
          </h2>
          <CategoryRail categories={categories} max={17} />
        </div>
      )}
    </div>
  );
}
