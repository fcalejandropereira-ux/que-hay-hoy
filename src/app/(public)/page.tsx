import Link from "next/link";

import { ArrowRightIcon, ClockIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { BusinessCard, getRecentBusinesses } from "@/features/businesses";
import { CategoryIcon, getCategories } from "@/features/categories";
import { NearbyButton, SearchForm } from "@/features/discovery";
import { PostCard, getLivePosts, limitPerBusiness } from "@/features/posts";
import { cityDayRange } from "@/lib/datetime";

/**
 * El Home.
 *
 * Qué ordena esta pantalla antes de que existan datos de comportamiento: la
 * vigencia y la fecha. Lo que está activo ahora mismo, de lo más reciente a lo
 * más antiguo. Es la decisión que menos promete y la única que se puede
 * explicar a un negocio sin mentirle.
 *
 * Lo que se descartó y por qué:
 *
 * · **Por popularidad.** No hay datos todavía, y cuando los haya el primer día
 *   consagraría a quien llegó primero.
 * · **Aleatorio.** Recargar la página cambiaría el orden y nadie sabría si ya
 *   vio algo.
 * · **Los verificados arriba.** Verificar dice que el negocio es quien dice
 *   ser, no que su contenido sea mejor. Mezclarlo convierte un sello de
 *   identidad en un puesto de pago encubierto.
 *
 * Lo único que corrige la cronología es el tope por negocio: sin él, quien más
 * publica se queda con la pantalla entera.
 */
export default async function HomePage() {
  const [posts, terminanHoy, categories, businesses] = await Promise.all([
    getLivePosts({ limit: 18 }),
    getLivePosts({ endsBefore: cityDayRange().end, limit: 1 }),
    getCategories(),
    getRecentBusinesses(4),
  ]);

  const feed = limitPerBusiness(posts, 2).slice(0, 6);
  const hayUrgencias = terminanHoy.length > 0;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-12 px-6 py-12 sm:py-16">
      <section className="flex flex-col items-start gap-5">
        <Badge variant="secondary">
          {siteConfig.city.name}, {siteConfig.city.country}
        </Badge>

        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          {siteConfig.name}
        </h1>

        <p className="max-w-xl text-lg text-pretty text-muted-foreground">
          {siteConfig.tagline} Lo que los negocios de la ciudad están ofreciendo
          ahora mismo.
        </p>

        <div className="w-full max-w-xl">
          <SearchForm />
        </div>

        <NearbyButton />
      </section>

      {/* El aviso solo aparece cuando hay algo que de verdad se acaba hoy: un
          enlace permanente a una pantalla vacía enseña a ignorarlo. */}
      {hayUrgencias && (
        <Link
          href="/hoy"
          className="flex items-center gap-3 rounded-xl border border-border/60 p-4 transition-colors hover:bg-muted/40"
        >
          <ClockIcon
            className="size-5 shrink-0 text-muted-foreground"
            aria-hidden
          />
          <span className="flex-1 text-sm">
            <span className="font-medium">Hay cosas que terminan hoy.</span>{" "}
            <span className="text-muted-foreground">
              Míralas antes de que se acaben.
            </span>
          </span>
          <ArrowRightIcon
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden
          />
        </Link>
      )}

      <section>
        <h2 className="text-xl font-semibold tracking-tight">
          Hoy en {siteConfig.city.name}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Lo que está vigente en este momento.
        </p>

        {feed.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-border/60 p-8 text-center text-sm text-muted-foreground">
            Todavía no hay nada publicado hoy. Vuelve más tarde, o{" "}
            <Link href="/mi-negocio/nuevo" className="underline">
              registra tu negocio
            </Link>{" "}
            y sé el primero.
          </p>
        ) : (
          <div className="mt-5 grid gap-4">
            {feed.map((post) => (
              <PostCard key={post.id} post={post} business={post.business} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-xl font-semibold tracking-tight">
          Explora por categoría
        </h2>

        <nav
          aria-label="Categorías"
          className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3"
        >
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/categorias/${category.slug}`}
              className="flex items-center gap-2 rounded-lg border border-border/60 p-3 text-sm transition-colors hover:bg-muted/40"
            >
              <CategoryIcon
                name={category.icon}
                className="size-4 shrink-0 text-muted-foreground"
              />
              <span className="truncate">{category.name}</span>
            </Link>
          ))}
        </nav>
      </section>

      {businesses.length > 0 && (
        <section>
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-xl font-semibold tracking-tight">
              Negocios nuevos
            </h2>
            <Button asChild variant="ghost" size="sm">
              <Link href="/negocios">
                Ver todos
                <ArrowRightIcon aria-hidden />
              </Link>
            </Button>
          </div>

          <div className="mt-5 grid gap-3">
            {businesses.map((business) => (
              <BusinessCard key={business.id} business={business} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
