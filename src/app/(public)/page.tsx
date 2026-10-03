import Link from "next/link";

import {
  ArrowRightIcon,
  MoonIcon,
  PercentIcon,
  StoreIcon,
  SunIcon,
} from "lucide-react";
import { cn } from "cn";

import { Chispas } from "@/components/brand/logo";
import { Pegatina } from "@/components/brand/pegatina";
import { SectionTitle } from "@/components/brand/section-title";
import { SeeAllLink } from "@/components/brand/see-all-link";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import {
  BusinessCard,
  estaAbierto,
  getApprovedBusinesses,
} from "@/features/businesses";
import { CategoryRail, getCategories } from "@/features/categories";
import { NearbyButton, SearchForm } from "@/features/discovery";
import {
  PostCard,
  RefrescarAlVolver,
  compararMomentos,
  getAgenda,
  getLivePosts,
  limitPerBusiness,
  momentoDe,
} from "@/features/posts";
import { cityHour, formatLongDay, formatTime } from "@/lib/datetime";

import css from "./portada.module.css";

/**
 * La portada.
 *
 * Qué ordena esta pantalla antes de que existan datos de comportamiento: la
 * vigencia y la fecha. Lo que está activo ahora mismo, de lo más reciente a lo
 * más antiguo. Es la decisión que menos promete y la única que se puede
 * explicar a un negocio sin mentirle. Se descartó ordenar por popularidad
 * (consagraría a quien llegó primero), al azar (recargar cambiaría el orden) y
 * poner arriba a los verificados (convertiría un sello de identidad en un
 * puesto de pago encubierto).
 *
 * Lo único que corrige la cronología es el tope por negocio: sin él, quien más
 * publica se queda con la pantalla entera.
 *
 * El rediseño (ADR 0027) la ordena como la mira alguien en la calle: primero
 * qué buscar y qué está abierto, después «Solo hoy» —en una franja de noche,
 * porque es lo único con prisa—, luego todo lo vigente y los negocios. Desde
 * el ADR 0030, la franja es lo que ocurre hoy, con el mismo orden y los
 * mismos avisos que la pantalla de «Solo hoy». Los atajos llevan su número
 * cuando lo hay: «Abierto ahora (3)» dice más que un botón que puede llevar a
 * una pantalla vacía, y un «0» en la portada solo dice que no hay nada.
 *
 * La cabecera (ADR 0031) es un cartel: el logo pegado como una pegatina,
 * vectorial, y la ciudad en grande al lado, de modo que se lee «¿Qué hay
 * hoy? … en San Miguel». De noche en la ciudad se enciende como un rótulo.
 */
export default async function HomePage(props: PageProps<"/">) {
  const ahora = new Date();

  const [posts, agenda, categories, businesses, franja] = await Promise.all([
    getLivePosts({ limit: 30 }),
    getAgenda(ahora),
    getCategories(),
    getApprovedBusinesses(),
    franjaDelDia(props, ahora),
  ]);

  const deHoy = agenda.hoy
    .map((post) => ({ ...post, momento: momentoDe(post.ocurrencia, ahora) }))
    .sort(compararMomentos);
  const urgentes = limitPerBusiness(deHoy, 2).slice(0, 6);
  const idsUrgentes = new Set(urgentes.map((post) => post.id));
  const feed = limitPerBusiness(
    posts.filter((post) => !idsUrgentes.has(post.id)),
    2,
  ).slice(0, 9);
  const promociones = posts.filter((post) => post.type === "promotion").length;

  const abiertos = businesses.filter((business) => estaAbierto(business.hours));
  // Primero los abiertos: es lo que se puede aprovechar ya.
  const escaparate = [
    ...abiertos,
    ...businesses.filter((business) => !abiertos.includes(business)),
  ].slice(0, 6);

  const deNoche = franja === "noche";
  const Astro = deNoche ? MoonIcon : SunIcon;

  return (
    <div className="flex flex-col">
      <RefrescarAlVolver />

      {/* --- Portada: el cartel ------------------------------------------ */}
      <section
        className={cn(
          "marca-grano relative overflow-hidden bg-background text-foreground",
          deNoche && "dark",
        )}
      >
        <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-12 sm:px-6 sm:pt-10 lg:pt-12 lg:pb-20">
          <p className="sello flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
            <Astro className="size-3.5 text-marca-ambar" aria-hidden />
            <span>{formatLongDay()}</span>
            <span aria-hidden className="text-marca-ambar">
              ·
            </span>
            <span>{formatTime(ahora.toISOString())}</span>
          </p>

          {/* En el móvil, la pegatina y la ciudad comparten la primera fila y
              lo demás va debajo a todo el ancho. En el ordenador, la pegatina
              ocupa su columna y lo demás se apila a su lado; las filas `1fr`
              de los extremos absorben lo que sobre de alto. */}
          <div className="mt-6 grid grid-cols-[minmax(0,0.92fr)_minmax(0,1fr)] items-center gap-x-4 gap-y-7 sm:mt-8 sm:gap-x-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:grid-rows-[1fr_auto_auto_auto_auto_1fr] lg:gap-x-16 lg:gap-y-0">
            <Pegatina
              destino={urgentes.length > 0 ? "solo-hoy" : "hoy"}
              className="w-full max-w-[30rem] justify-self-center lg:row-span-6"
            />

            <h1 className="text-[clamp(2.7rem,13.4vw,4rem)] leading-[0.86] font-black tracking-[-0.035em] sm:text-[5.6rem] lg:col-start-2 lg:row-start-2 lg:text-[clamp(6.25rem,8.6vw,8.5rem)]">
              <span className="sr-only">
                ¿Qué hay hoy en {siteConfig.city.name}?
              </span>
              <span aria-hidden className="block">
                <span className="mb-[0.12em] block text-[0.32em] leading-none font-extrabold tracking-normal text-marca-brasa">
                  en
                </span>
                {siteConfig.city.name.split(" ").map((palabra, i, todas) => (
                  <span key={i} className={css.linea}>
                    <span
                      style={{ "--i": i } as React.CSSProperties}
                      className="relative"
                    >
                      {palabra}
                      {i === todas.length - 1 && <Subrayado />}
                    </span>
                  </span>
                ))}
              </span>
            </h1>

            <p className="col-span-2 max-w-md text-lg text-pretty text-muted-foreground sm:text-xl lg:col-span-1 lg:col-start-2 lg:row-start-3 lg:mt-7">
              Promociones, productos y novedades de los negocios de la ciudad.
              Publicado hoy, vigente ahora.
            </p>

            <SearchForm
              grande
              className={cn(
                css.buscador,
                "col-span-2 max-w-xl lg:col-span-1 lg:col-start-2 lg:row-start-4 lg:mt-8",
              )}
            />

            <div className="col-span-2 -mt-2 flex flex-wrap items-center gap-2 lg:col-span-1 lg:col-start-2 lg:row-start-5 lg:mt-5">
              <Atajo href="/negocios?abierto=1">
                <span className="size-2 rounded-full bg-abierto" aria-hidden />
                Abierto ahora
                <Cuenta n={abiertos.length} />
              </Atajo>
              {urgentes.length > 0 && (
                <Atajo href="/hoy">
                  <Chispas className="marca-latido size-4" />
                  Solo hoy
                  <Cuenta n={deHoy.length} />
                </Atajo>
              )}
              {promociones > 0 && (
                <Atajo href="/promociones">
                  <PercentIcon
                    className="size-4 text-marca-brasa"
                    aria-hidden
                  />
                  Promociones
                  <Cuenta n={promociones} />
                </Atajo>
              )}
              <NearbyButton variante="chip" />
            </div>
          </div>
        </div>

        {/* Los rayos se apagan antes del borde en vez de cortarse en seco. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-[1] h-40 bg-gradient-to-b from-transparent to-background"
        />
      </section>

      {/* --- Categorías --------------------------------------------------- */}
      <section
        className={cn(
          "mx-auto w-full max-w-6xl px-4 sm:px-6",
          // De noche la cabecera acaba en un borde, y pide aire.
          deNoche ? "pt-8" : "pt-2",
        )}
      >
        <h2 className="sello mb-3 text-muted-foreground">
          Explora por categoría
        </h2>
        <CategoryRail categories={categories} max={10} />
      </section>

      {/* --- Solo hoy: la franja de noche --------------------------------- */}
      {urgentes.length > 0 && (
        <section
          id="solo-hoy"
          tabIndex={-1}
          className="dark marca-grano mt-12 bg-background text-foreground outline-none"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <SectionTitle
              titulo="Solo hoy"
              lead="Lo que pasa hoy en la ciudad: primero lo que está a punto de empezar."
              icono={<Chispas className="marca-latido size-7 sm:size-8" />}
              accion={<SeeAllLink href="/hoy">Ver todo</SeeAllLink>}
            />
            {/* `relative` en los dos rieles: el texto para lectores de
                pantalla de las tarjetas es absoluto y, sin un contenedor que
                lo sujete, se salía del riel y ensanchaba la página en el
                móvil (465 px de documento en una pantalla de 390). */}
            <div className="riel riel-rejilla relative mt-7 [--riel-margen:1rem] sm:[--riel-margen:1.5rem]">
              {urgentes.map((post) => (
                <PostCard key={post.id} post={post} business={post.business} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* --- Vigente ahora ------------------------------------------------ */}
      <section
        id="hoy"
        tabIndex={-1}
        className="mx-auto mt-14 w-full max-w-6xl px-4 outline-none sm:px-6"
      >
        <SectionTitle
          titulo={`Hoy en ${siteConfig.city.name}`}
          lead="Lo que está en marcha y lo que ya está anunciado."
        />

        {feed.length === 0 && urgentes.length === 0 ? (
          <Vacio />
        ) : feed.length === 0 ? (
          <p className="mt-6 rounded-3xl border border-dashed border-border p-8 text-center text-muted-foreground">
            Lo único que hay ahora es lo de hoy. Míralo arriba antes de que se
            acabe.
          </p>
        ) : (
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {feed.map((post) => (
              <PostCard key={post.id} post={post} business={post.business} />
            ))}
          </div>
        )}
      </section>

      {/* --- Negocios ----------------------------------------------------- */}
      {escaparate.length > 0 && (
        <section className="mx-auto mt-16 w-full max-w-6xl px-4 sm:px-6">
          <SectionTitle
            titulo={abiertos.length > 0 ? "Abierto ahora" : "Negocios"}
            lead={
              abiertos.length > 0
                ? "Los que puedes visitar en este momento, y los que abren pronto."
                : `Lo que hay en ${siteConfig.city.name}.`
            }
            accion={<SeeAllLink href="/negocios">Ver todos</SeeAllLink>}
          />
          <div className="riel riel-rejilla relative mt-7 [--riel-margen:1rem] sm:[--riel-margen:1.5rem]">
            {escaparate.map((business) => (
              <BusinessCard
                key={business.id}
                business={business}
                variante="tarjeta"
              />
            ))}
          </div>
        </section>
      )}

      {/* --- Para negocios ------------------------------------------------ */}
      <ParaNegocios />
    </div>
  );
}

/** El trazo ámbar debajo de la ciudad, como subrayado a rotulador. */
function Subrayado() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 24"
      preserveAspectRatio="none"
      className={cn(
        css.subrayado,
        "absolute -bottom-[0.08em] left-0 -z-[1] h-[0.17em] w-full text-marca-ambar",
      )}
    >
      <path
        pathLength={1}
        d="M4 16 C 48 6, 120 4, 196 12"
        stroke="currentColor"
        strokeWidth="9"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/**
 * Un atajo de la portada. Al pasar por encima se levanta sobre una sombra
 * dura, la de la etiqueta y la pegatina.
 */
function Atajo({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex h-10 items-center gap-2 rounded-full border border-foreground/15 bg-card px-4 text-sm font-semibold transition-[border-color,box-shadow,translate] duration-150 hover:-translate-x-px hover:-translate-y-px hover:border-foreground hover:shadow-[2px_3px_0_var(--foreground)] motion-reduce:transition-none"
    >
      {children}
    </Link>
  );
}

/** El número de un atajo. Un cero no se enseña: solo diría que no hay nada. */
function Cuenta({ n }: { n: number }) {
  if (n === 0) return null;

  return (
    <span className="rounded-full bg-secondary px-1.5 py-0.5 text-xs tabular-nums">
      {n}
    </span>
  );
}

/**
 * De día o de noche en la ciudad. De seis de la tarde a cinco de la mañana
 * la cabecera es de noche (`dark`): en San Miguel anochece hacia las seis
 * todo el año, y quien mira a esa hora busca otra cosa que a mediodía.
 *
 * En desarrollo, `?franja=dia` o `?franja=noche` enseña la otra mitad sin
 * esperar a que cambie la hora. En producción se ignora.
 */
async function franjaDelDia(
  props: PageProps<"/">,
  ahora: Date,
): Promise<"dia" | "noche"> {
  if (process.env.NODE_ENV === "development") {
    const { franja } = await props.searchParams;
    if (franja === "dia" || franja === "noche") return franja;
  }

  const hora = cityHour(ahora);
  return hora >= 18 || hora < 5 ? "noche" : "dia";
}

function Vacio() {
  return (
    <div className="mt-7 flex flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-14 text-center">
      <div className="marca-mancha flex size-20 items-center justify-center">
        <Chispas className="size-9 [&_path]:stroke-marca-tinta" />
      </div>
      <p className="mt-6 max-w-sm text-pretty text-muted-foreground">
        Todavía no hay nada publicado hoy. Vuelve más tarde, o{" "}
        <Link
          href="/mi-negocio/nuevo"
          className="font-semibold text-foreground underline underline-offset-4 hover:text-marca-brasa"
        >
          registra tu negocio
        </Link>{" "}
        y sé el primero.
      </p>
    </div>
  );
}

/**
 * La otra mitad del producto. La plataforma no existe sin los negocios que
 * publican, y la portada es donde los ve el dueño de uno.
 */
function ParaNegocios() {
  const pasos = [
    {
      titulo: "Crea tu perfil",
      texto: "Nombre, categoría y dirección. En dos minutos, y gratis.",
    },
    {
      titulo: "Publica lo de hoy",
      texto:
        "Eventos con su hora, ofertas de un día y promociones que se repiten solas.",
    },
    {
      titulo: "Mira quién te ve",
      texto: "Cuánta gente visita tu perfil y cuánta te escribe.",
    },
  ];

  return (
    <section className="mx-auto mt-20 w-full max-w-6xl px-4 sm:px-6">
      <div className="marca-grano relative overflow-hidden rounded-[2rem] bg-primary p-7 text-primary-foreground sm:p-12">
        <div className="grid items-center gap-10 md:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="sello flex items-center gap-2">
              <StoreIcon className="size-4" aria-hidden />
              Para negocios de {siteConfig.city.name}
            </p>
            <h2 className="mt-4 text-4xl leading-[1] font-black text-balance sm:text-5xl">
              Que la ciudad sepa lo que tienes hoy.
            </h2>
            <p className="mt-4 max-w-md text-lg text-pretty opacity-80">
              Publica tus promociones y tu catálogo, y entérate de cuánta gente
              los mira. Crear el perfil es gratis.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Button asChild size="lg" variant="tinta">
                <Link href="/mi-negocio/nuevo">
                  Registrar mi negocio
                  <ArrowRightIcon aria-hidden />
                </Link>
              </Button>
              <Link
                href="/para-negocios"
                className="font-semibold underline underline-offset-4"
              >
                Ver planes y precios
              </Link>
            </div>
          </div>

          <ol className="grid gap-3">
            {pasos.map((paso, i) => (
              <li
                key={paso.titulo}
                className="flex items-start gap-4 rounded-2xl bg-background/85 p-4 text-foreground shadow-sm"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-foreground font-display text-lg font-black text-background">
                  {i + 1}
                </span>
                <div>
                  <p className="font-display text-lg font-extrabold">
                    {paso.titulo}
                  </p>
                  <p className="text-sm text-muted-foreground">{paso.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
