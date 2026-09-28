import Link from "next/link";

import { ArrowRightIcon, PercentIcon, StoreIcon } from "lucide-react";

import { Chispas, Logo } from "@/components/brand/logo";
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
import { formatLongDay, formatTime } from "@/lib/datetime";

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
 * mismos avisos que la pantalla de «Solo hoy». Los atajos llevan su número: «Abierto ahora (3)» dice más que un
 * botón que puede llevar a una pantalla vacía.
 */
export default async function HomePage() {
  const ahora = new Date();

  const [posts, agenda, categories, businesses] = await Promise.all([
    getLivePosts({ limit: 30 }),
    getAgenda(ahora),
    getCategories(),
    getApprovedBusinesses(),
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

  return (
    <div className="flex flex-col">
      <RefrescarAlVolver />

      {/* --- Portada ------------------------------------------------------ */}
      <section className="marca-sol marca-grano overflow-hidden">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pt-8 pb-12 sm:px-6 sm:pt-12 md:grid-cols-[1.2fr_0.8fr] md:pt-16 md:pb-20">
          <div>
            <p className="sello flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
              <Chispas className="size-4" />
              <span>{siteConfig.city.name}</span>
              <span aria-hidden className="text-marca-ambar">
                ·
              </span>
              <span>{formatLongDay()}</span>
              <span aria-hidden className="text-marca-ambar">
                ·
              </span>
              <span>{formatTime(new Date().toISOString())}</span>
            </p>

            <h1 className="mt-4 text-[clamp(2.6rem,9vw,4.9rem)] leading-[0.95] font-black tracking-tight text-balance">
              ¿Qué hay{" "}
              <span className="relative inline-block whitespace-nowrap">
                hoy
                <Subrayado />
              </span>{" "}
              en {siteConfig.city.name}?
            </h1>

            <p className="mt-6 max-w-xl text-lg text-pretty text-muted-foreground sm:text-xl">
              Promociones, productos y novedades de los negocios de la ciudad.
              Publicado hoy, vigente ahora.
            </p>

            <SearchForm grande className="mt-7 max-w-xl" />

            <div className="mt-4 flex flex-wrap items-center gap-2">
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

          {/* En el ordenador, el logo y el pulso de la ciudad. En el móvil
              sobra: el logo ya está en la cabecera y lo urgente es buscar. */}
          <div className="relative hidden justify-center md:flex">
            <div className="relative">
              <Logo
                size="xl"
                priority
                className="h-64 w-auto -rotate-3 drop-shadow-xl"
              />
              <Pulso
                publicaciones={posts.length}
                abiertos={abiertos.length}
                soloHoy={deHoy.length}
              />
            </div>
          </div>
        </div>
      </section>

      {/* --- Categorías --------------------------------------------------- */}
      <section className="mx-auto w-full max-w-6xl px-4 pt-2 sm:px-6">
        <h2 className="sello mb-3 text-muted-foreground">
          Explora por categoría
        </h2>
        <CategoryRail categories={categories} max={10} />
      </section>

      {/* --- Solo hoy: la franja de noche --------------------------------- */}
      {urgentes.length > 0 && (
        <section className="dark marca-grano mt-12 bg-background text-foreground">
          <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <SectionTitle
              titulo="Solo hoy"
              lead="Lo que pasa hoy en la ciudad: primero lo que está a punto de empezar."
              icono={<Chispas className="marca-latido size-7 sm:size-8" />}
              accion={<SeeAllLink href="/hoy">Ver todo</SeeAllLink>}
            />
            <div className="riel riel-rejilla mt-7 [--riel-margen:1rem] sm:[--riel-margen:1.5rem]">
              {urgentes.map((post) => (
                <PostCard key={post.id} post={post} business={post.business} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* --- Vigente ahora ------------------------------------------------ */}
      <section className="mx-auto mt-14 w-full max-w-6xl px-4 sm:px-6">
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
          <div className="riel riel-rejilla mt-7 [--riel-margen:1rem] sm:[--riel-margen:1.5rem]">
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

/** El trazo ámbar debajo de «hoy», como subrayado a rotulador. */
function Subrayado() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 24"
      preserveAspectRatio="none"
      className="absolute -bottom-2 left-0 -z-[1] h-4 w-full text-marca-ambar sm:-bottom-3 sm:h-5"
    >
      <path
        d="M4 16 C 48 6, 120 4, 196 12"
        stroke="currentColor"
        strokeWidth="9"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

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
      className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold transition-colors hover:border-marca-ambar hover:bg-accent"
    >
      {children}
    </Link>
  );
}

function Cuenta({ n }: { n: number }) {
  return (
    <span className="rounded-full bg-secondary px-1.5 py-0.5 text-xs tabular-nums">
      {n}
    </span>
  );
}

/**
 * «Ahora mismo»: tres cifras vivas junto al logo. Dicen, antes de leer nada,
 * que esto se mueve a la hora a la que se está mirando.
 */
function Pulso({
  publicaciones,
  abiertos,
  soloHoy,
}: {
  publicaciones: number;
  abiertos: number;
  soloHoy: number;
}) {
  const cifras = [
    { n: publicaciones, texto: publicaciones === 1 ? "vigente" : "vigentes" },
    { n: abiertos, texto: abiertos === 1 ? "abierto" : "abiertos" },
    { n: soloHoy, texto: "solo hoy" },
  ];

  return (
    <div className="absolute -bottom-24 -left-28 w-60 rotate-2 rounded-3xl border border-border bg-card/95 p-4 shadow-xl shadow-marca-tinta/10 backdrop-blur">
      <p className="sello flex items-center gap-1.5 text-muted-foreground">
        <span className="size-1.5 rounded-full bg-abierto" aria-hidden />
        Ahora mismo
      </p>
      <dl className="mt-3 grid grid-cols-3 gap-2">
        {cifras.map((cifra) => (
          <div key={cifra.texto}>
            <dt className="sr-only">{cifra.texto}</dt>
            <dd>
              <span className="block font-display text-3xl leading-none font-black tabular-nums">
                {cifra.n}
              </span>
              <span className="mt-1 block text-[0.7rem] leading-tight text-muted-foreground">
                {cifra.texto}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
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
            <Button asChild size="lg" variant="tinta" className="mt-8">
              <Link href="/mi-negocio/nuevo">
                Registrar mi negocio
                <ArrowRightIcon aria-hidden />
              </Link>
            </Button>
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
