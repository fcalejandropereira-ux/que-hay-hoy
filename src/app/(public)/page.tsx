import Link from "next/link";

import { ArrowRightIcon, StoreIcon } from "lucide-react";

import { Chispas, Logo } from "@/components/brand/logo";
import { SectionTitle } from "@/components/brand/section-title";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { BusinessCard, getRecentBusinesses } from "@/features/businesses";
import { CategoryBand, getCategories } from "@/features/categories";
import { NearbyButton, SearchForm } from "@/features/discovery";
import { PostCard, getLivePosts, limitPerBusiness } from "@/features/posts";
import { cityDayRange, formatLongDay } from "@/lib/datetime";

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
 *
 * Sobre la estética: la portada es la única pantalla con el logo en grande y
 * con el resplandor ámbar de fondo. Ese privilegio es lo que la hace la
 * portada; repetirlo en las demás lo gastaría.
 * Ver `docs/decisions/0022-identidad-visual.md`.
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
    <div className="flex flex-col">
      {/* --- Portada -------------------------------------------------------
          El sol y el grano son dos pseudoelementos de CSS: cero peticiones,
          cero imágenes, y el texto encima siempre se lee porque nada de lo
          que hay detrás llega a ser oscuro. */}
      <section className="marca-sol marca-grano relative overflow-hidden">
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-6 pt-12 pb-14 text-center sm:pt-16">
          <Logo size="xl" priority className="drop-shadow-sm" />

          <p className="mt-7 font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">
            {siteConfig.city.name}, {siteConfig.city.country}
            <span className="mx-2 text-marca-ambar" aria-hidden>
              ·
            </span>
            {formatLongDay()}
          </p>

          <h1 className="mt-4 max-w-2xl text-4xl leading-[1.05] font-black text-balance sm:text-6xl">
            Lo que hay hoy en {siteConfig.city.name},
            <br className="hidden sm:inline" />{" "}
            <span className="text-marca-brasa">antes de que se acabe.</span>
          </h1>

          <p className="mt-5 max-w-xl text-lg text-pretty text-muted-foreground">
            Promociones, productos y novedades de los negocios de la ciudad.
            Publicado hoy, vigente ahora.
          </p>

          <div className="mt-8 w-full max-w-xl">
            <SearchForm />
          </div>

          <NearbyButton className="mt-3" />
        </div>
      </section>

      <CategoryBand categories={categories} />

      <div className="mx-auto flex w-full max-w-3xl flex-col gap-14 px-6 py-12">
        {/* El aviso solo aparece cuando hay algo que de verdad se acaba hoy: un
            enlace permanente a una pantalla vacía enseña a ignorarlo. Y es el
            único sitio de la web donde algo se mueve, porque es lo único que
            tiene prisa de verdad. */}
        {hayUrgencias && (
          <Link
            href="/hoy"
            className="tarjeta-marca group flex items-center gap-4 rounded-xl border border-marca-ambar/60 bg-accent p-4"
          >
            <Chispas className="marca-latido size-6" />
            <span className="flex-1 text-sm">
              <span className="font-semibold">Hay cosas que terminan hoy.</span>{" "}
              <span className="text-muted-foreground">
                Míralas antes de que se acaben.
              </span>
            </span>
            <ArrowRightIcon
              className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        )}

        <section>
          <SectionTitle
            titulo={`Hoy en ${siteConfig.city.name}`}
            lead="Lo que está vigente en este momento."
          />

          {feed.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-border bg-card p-10 text-center">
              <Chispas className="mx-auto size-7" />
              <p className="mt-4 text-sm text-muted-foreground">
                Todavía no hay nada publicado hoy. Vuelve más tarde, o{" "}
                <Link
                  href="/mi-negocio/nuevo"
                  className="font-medium text-foreground underline underline-offset-4 hover:text-marca-brasa"
                >
                  registra tu negocio
                </Link>{" "}
                y sé el primero.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-4">
              {feed.map((post) => (
                <PostCard key={post.id} post={post} business={post.business} />
              ))}
            </div>
          )}
        </section>

        {businesses.length > 0 && (
          <section>
            <div className="flex items-end justify-between gap-4">
              <SectionTitle
                titulo="Negocios nuevos"
                lead="Los últimos en abrir su sitio aquí."
              />
              <Button asChild variant="ghost" size="sm" className="shrink-0">
                <Link href="/negocios">
                  Ver todos
                  <ArrowRightIcon aria-hidden />
                </Link>
              </Button>
            </div>

            <div className="mt-6 grid gap-3">
              {businesses.map((business) => (
                <BusinessCard key={business.id} business={business} />
              ))}
            </div>
          </section>
        )}

        {/* La otra mitad del producto. Hasta ahora la portada solo hablaba a
            quien viene a mirar, y la plataforma no existe sin los negocios que
            publican. */}
        <section className="rounded-2xl border border-border bg-marca-tinta p-8 text-background sm:p-10">
          <div className="flex items-start gap-3">
            <StoreIcon
              className="mt-1 size-5 shrink-0 text-marca-ambar"
              aria-hidden
            />
            <div>
              <h2 className="text-2xl font-extrabold text-balance text-background">
                ¿Tienes un negocio en {siteConfig.city.name}?
              </h2>
              <p className="mt-3 max-w-md text-sm text-pretty text-background/70">
                Publica tus promociones y tus productos, y entérate de cuánta
                gente los mira. Crear el perfil es gratis.
              </p>
              <Button asChild size="lg" className="mt-6">
                <Link href="/mi-negocio/nuevo">
                  Registrar mi negocio
                  <ArrowRightIcon aria-hidden />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
