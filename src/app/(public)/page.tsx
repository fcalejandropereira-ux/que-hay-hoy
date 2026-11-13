import Link from "next/link";

import { ArrowRightIcon, StoreIcon } from "lucide-react";
import { cn } from "cn";

import { Atajo, Cuenta } from "@/components/brand/atajo";
import { DorsoDeLaHoja } from "@/components/brand/dorso-de-la-hoja";
import { HojaDelDia } from "@/components/brand/hoja-del-dia";
import { Chispas } from "@/components/brand/logo";
import { SectionTitle } from "@/components/brand/section-title";
import { SeeAllLink } from "@/components/brand/see-all-link";
import { Pantalla } from "@/components/layout/pantalla";
import { siteConfig } from "@/config/site";
import {
  BusinessCard,
  estaAbierto,
  getApprovedBusinesses,
} from "@/features/businesses";
import { CategoryRail, getCategories } from "@/features/categories";
import { NearbyButton, SearchForm } from "@/features/discovery";
import {
  Boleto,
  PostCard,
  RefrescarAlVolver,
  TarjetaMomento,
  compararMomentos,
  getAgenda,
  getLivePosts,
  limitPerBusiness,
  momentoDe,
} from "@/features/posts";
import { cityDate, cityHour } from "@/lib/datetime";

import css from "./portada.module.css";

/**
 * La portada: la hoja de hoy.
 *
 * Arriba, la hoja del almanaque (ADR 0037): el día en grande, la hora de San
 * Miguel y, debajo de la perforación, lo que hay hoy contado en una frase.
 * La primera vez que se abre cada día, la hoja de ayer se arranca y cae. Al
 * lado —debajo en el móvil— el buscador y los atajos.
 *
 * Después, como se lee una aplicación en la calle, de lo más urgente a lo
 * que puede esperar: **lo que pasa ahora** (en tarjetas a toda foto que se
 * deslizan), las categorías, **lo que viene más tarde hoy** (en boletos con
 * su hora), las promociones, quién está **abierto ahora**, el resto de lo
 * vigente y lo que ya está anunciado para mañana. Y para cerrar, **el dorso
 * de la hoja** (ADR 0040): el refrán del día, la luna y las fechas que
 * vienen, que cambian cada día aunque nadie haya publicado.
 *
 * Qué ordena cada sección, antes de que existan datos de comportamiento: la
 * vigencia y la fecha. Se descartó ordenar por popularidad (consagraría a
 * quien llegó primero), al azar (recargar cambiaría el orden) y poner arriba
 * a los verificados (convertiría un sello de identidad en un puesto de pago
 * encubierto). Lo único que corrige la cronología es el tope por negocio.
 *
 * De noche en la ciudad, la pared donde cuelga la hoja se apaga (ADR 0031):
 * la hoja es papel y es lo que brilla.
 */
export default async function HomePage(props: PageProps<"/">) {
  const ahora = new Date();

  const [posts, agenda, categories, businesses, franja, arrancar] =
    await Promise.all([
      getLivePosts({ limit: 40 }),
      getAgenda(ahora),
      getCategories(),
      getApprovedBusinesses(),
      franjaDelDia(props, ahora),
      arranqueForzado(props),
    ]);

  const deHoy = agenda.hoy
    .map((post) => ({ ...post, momento: momentoDe(post.ocurrencia, ahora) }))
    .sort(compararMomentos);
  const ahoraMismo = limitPerBusiness(
    deHoy.filter((post) => post.momento.estado !== "mas-tarde"),
    2,
  ).slice(0, 8);
  const masTarde = limitPerBusiness(
    deHoy.filter((post) => post.momento.estado === "mas-tarde"),
    2,
  ).slice(0, 4);

  const yaVistos = new Set([...ahoraMismo, ...masTarde].map((p) => p.id));
  const restantes = posts.filter((post) => !yaVistos.has(post.id));
  const promociones = limitPerBusiness(
    restantes.filter((post) => post.type === "promotion"),
    1,
  ).slice(0, 8);
  const idsPromo = new Set(promociones.map((post) => post.id));
  const novedades = limitPerBusiness(
    restantes.filter((post) => !idsPromo.has(post.id)),
    2,
  ).slice(0, 6);
  const manana = limitPerBusiness(agenda.manana, 1).slice(0, 3);
  // Las marcas de la mecha de la hoja: la hora de lo que empieza hoy. Lo de
  // todo el día no tiene hora, y lo que empezó anoche no cabe en la de hoy.
  const diaDeHoy = cityDate(ahora);
  const marcas = deHoy
    .filter((post) => !post.ocurrencia.todoElDia)
    .filter((post) => post.ocurrencia.dia === diaDeHoy)
    .map((post) => post.ocurrencia.inicio);
  const totalPromos = posts.filter((post) => post.type === "promotion").length;

  // «Explora» solo enseña las categorías donde hay algo que ver: una vacía
  // es una puerta a una pantalla en blanco. La lista entera sigue en
  // /categorias, con las vacías al final.
  const conNegocio = new Set(
    businesses.map((business) => business.category_id),
  );
  const explora = categories.filter((category) => conNegocio.has(category.id));

  const abiertos = businesses.filter((business) => estaAbierto(business.hours));
  // Primero los abiertos: es lo que se puede aprovechar ya.
  const escaparate = (
    abiertos.length > 0
      ? abiertos
      : businesses.filter((business) => !abiertos.includes(business))
  ).slice(0, 6);

  const deNoche = franja === "noche";
  const nada = deHoy.length === 0 && posts.length === 0;

  return (
    <Pantalla>
      <RefrescarAlVolver />

      {/* --- La hoja de hoy ---------------------------------------------- */}
      <section
        data-noche-arriba={deNoche || undefined}
        className={cn(
          // `overflow-x-clip`: la hoja de ayer cae girando y no debe ensanchar
          // la página por la derecha.
          "marca-grano relative overflow-x-clip bg-background text-foreground",
          deNoche && "dark",
        )}
      >
        <div className="mx-auto grid w-full max-w-6xl gap-5 px-4 pt-3 pb-7 sm:px-6 md:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] md:items-center md:gap-14 md:pt-12 md:pb-16 lg:gap-20">
          <HojaDelDia
            ahora={ahora}
            forzarArranque={arrancar}
            href={deHoy.length > 0 ? "/hoy" : undefined}
            marcas={marcas}
            className="md:-rotate-2"
            notas={
              <Resumen
                planes={deHoy.length}
                promociones={totalPromos}
                abiertos={abiertos.length}
              />
            }
          />

          <div className="flex min-w-0 flex-col gap-4 md:gap-6">
            <div className="max-md:sr-only">
              <h1 className="text-[clamp(3rem,6.4vw,5.6rem)] leading-[0.88] font-black tracking-[-0.045em]">
                <span className="sr-only">¿Qué hay hoy en </span>
                <span aria-hidden>Hoy en </span>
                <span className="relative whitespace-nowrap">
                  {siteConfig.city.name}
                  <span className="sr-only">?</span>
                  <Subrayado />
                </span>
              </h1>
              <p className="mt-8 max-w-md text-lg text-muted-foreground">
                Lo que publican los negocios de la ciudad: promociones, eventos
                con su hora y quién está abierto ahora mismo.
              </p>
            </div>

            <SearchForm grande className="md:max-w-xl" />

            <div className="flex flex-wrap items-center gap-2">
              {abiertos.length > 0 && (
                <Atajo href="/negocios?abierto=1">
                  <span aria-hidden className="en-vivo text-abierto" />
                  Abierto ahora
                  <Cuenta n={abiertos.length} />
                </Atajo>
              )}
              {deHoy.length > 0 && (
                <Atajo href="/hoy">
                  <Chispas className="size-4" />
                  Solo hoy
                  <Cuenta n={deHoy.length} />
                </Atajo>
              )}
              <NearbyButton variante="chip" />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pt-8 sm:px-6 md:gap-16 md:pt-14">
        {/* --- Ahora en San Miguel --------------------------------------- */}
        {ahoraMismo.length > 0 && (
          <section id="ahora" tabIndex={-1} className="outline-none">
            <SectionTitle
              titulo="Pasando hoy"
              lead="Lo que está a punto de empezar y lo que ya está en marcha."
              icono={<span aria-hidden className="en-vivo text-marca-chispa" />}
              accion={<SeeAllLink href="/hoy">Agenda</SeeAllLink>}
            />
            {/* Tres por fila en una tableta y cuatro en el ordenador: con
                cuatro a 768 px las tarjetas medían 165 px y el título se
                cortaba. */}
            <div className="riel riel-rejilla relative mt-5 [--riel-ancho:15.5rem] sm:[--riel-margen:1.5rem] md:[--riel-columnas:3] lg:[--riel-columnas:4] md:max-lg:[&>*:nth-child(n+4)]:hidden lg:[&>*:nth-child(n+5)]:hidden">
              {ahoraMismo.map((post, i) => (
                <TarjetaMomento
                  key={post.id}
                  post={post}
                  ahora={ahora}
                  prioridad={i === 0}
                />
              ))}
            </div>
          </section>
        )}

        {/* --- Categorías -------------------------------------------------- */}
        {explora.length > 0 && (
          <section>
            <SectionTitle
              titulo="Explora"
              accion={<SeeAllLink href="/categorias">Categorías</SeeAllLink>}
            />
            <CategoryRail categories={explora} max={17} className="mt-5" />
          </section>
        )}

        {nada && <HojaEnBlanco />}

        {/* --- Más tarde hoy ----------------------------------------------- */}
        {masTarde.length > 0 && (
          <section>
            <SectionTitle
              titulo="Más tarde hoy"
              lead="Por orden de hora. Te avisamos una hora antes."
              accion={<SeeAllLink href="/hoy">Ver todo</SeeAllLink>}
            />
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {masTarde.map((post) => (
                <Boleto
                  key={post.id}
                  post={post}
                  ocurrencia={post.ocurrencia}
                  ahora={ahora}
                />
              ))}
            </div>
          </section>
        )}

        {/* --- Promociones ------------------------------------------------- */}
        {/* Sin «Ver todas»: ya no hay una página aparte de promociones, que
            hacía lo mismo que «Solo hoy» (ADR 0038). Lo de hoy está en la
            agenda; lo de temporada, aquí, en su negocio y en su categoría. */}
        {promociones.length > 0 && (
          <section>
            <SectionTitle
              titulo="Promociones"
              lead="Descuentos, 2x1 y precios de oferta de la ciudad."
            />
            <div className="riel riel-rejilla relative mt-5 [--riel-ancho:min(84%,20rem)] sm:[--riel-margen:1.5rem] md:[&>*:nth-child(n+7)]:hidden">
              {promociones.map((post) => (
                <PostCard key={post.id} post={post} business={post.business} />
              ))}
            </div>
          </section>
        )}

        {/* --- Abierto ahora ----------------------------------------------- */}
        {escaparate.length > 0 && (
          <section>
            <SectionTitle
              titulo={abiertos.length > 0 ? "Abierto ahora" : "Negocios"}
              icono={
                abiertos.length > 0 ? (
                  <span aria-hidden className="en-vivo text-abierto" />
                ) : undefined
              }
              lead={
                abiertos.length > 0
                  ? "Los que puedes visitar en este momento."
                  : `Lo que hay en ${siteConfig.city.name}.`
              }
              accion={
                <SeeAllLink
                  href={
                    abiertos.length > 0 ? "/negocios?abierto=1" : "/negocios"
                  }
                >
                  Ver todos
                </SeeAllLink>
              }
            />
            <div className="mt-5 grid gap-2.5 sm:hidden">
              {escaparate.slice(0, 4).map((business) => (
                <BusinessCard key={business.id} business={business} />
              ))}
            </div>
            <div className="mt-6 hidden gap-5 sm:grid sm:grid-cols-2 lg:grid-cols-3">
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

        {/* --- Lo demás vigente -------------------------------------------- */}
        {novedades.length > 0 && (
          <section>
            <SectionTitle
              titulo="También en la ciudad"
              lead="Novedades y lo que dura unos días más."
            />
            {/* En el móvil, una fila que se desliza, como las promociones:
                seis tarjetas una debajo de otra eran 3.400 px de scroll —casi
                media portada— antes de llegar a «Mañana». */}
            <div className="riel riel-rejilla relative mt-5 [--riel-ancho:min(84%,20rem)] sm:[--riel-margen:1.5rem] md:[--riel-columnas:2] lg:[--riel-columnas:3]">
              {novedades.map((post) => (
                <PostCard key={post.id} post={post} business={post.business} />
              ))}
            </div>
          </section>
        )}

        {/* --- Mañana ------------------------------------------------------ */}
        {manana.length > 0 && (
          <section>
            <SectionTitle
              titulo="Mañana"
              lead="Ya está anunciado. Mañana sale arriba, con su aviso."
              accion={<SeeAllLink href="/hoy#manana">Ver todo</SeeAllLink>}
            />
            {/* Dos por fila en una tableta (el tercero se guarda) y tres en
                el ordenador: tres boletos a 768 px no dejaban sitio ni para
                el nombre del negocio. */}
            <div className="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3 md:max-lg:[&>*:nth-child(n+3)]:hidden">
              {manana.map((post) => (
                <Boleto
                  key={post.id}
                  post={post}
                  ocurrencia={post.ocurrencia}
                  ahora={ahora}
                  manana
                />
              ))}
            </div>
          </section>
        )}

        {/* --- El cierre: el dorso de la hoja y la otra mitad del producto.
            Uno al lado del otro en el ordenador; en el móvil, el dorso
            primero y la invitación al negocio al final, como siempre. */}
        <div
          className={cn(
            "grid gap-6 lg:gap-8",
            !nada &&
              "lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-stretch",
          )}
        >
          <DorsoDeLaHoja
            ahora={ahora}
            className={cn(nada && "mx-auto w-full max-w-xl")}
          />
          {!nada && <ParaNegocios />}
        </div>
      </div>
    </Pantalla>
  );
}

/**
 * La frase de debajo de la perforación: lo que hay hoy, contado. Solo dice
 * lo que no es cero; si no hay nada, lo dice tal cual.
 */
function Resumen({
  planes,
  promociones,
  abiertos,
}: {
  planes: number;
  promociones: number;
  abiertos: number;
}) {
  const partes: React.ReactNode[] = [];
  if (planes > 0) {
    partes.push(
      <strong key="p">
        {planes} {planes === 1 ? "plan" : "planes"}
      </strong>,
    );
  }
  if (promociones > 0) {
    partes.push(
      <strong key="o">
        {promociones} {promociones === 1 ? "promoción" : "promociones"}
      </strong>,
    );
  }
  if (abiertos > 0) {
    partes.push(
      <strong key="a">
        {abiertos} {abiertos === 1 ? "negocio abierto" : "negocios abiertos"}
      </strong>,
    );
  }

  if (planes === 0 && promociones === 0) {
    return (
      <>
        La hoja de hoy está en blanco.{" "}
        {abiertos > 0 ? (
          <>De momento hay {partes[0]} ahora mismo.</>
        ) : (
          "Vuelve más tarde."
        )}
      </>
    );
  }

  return (
    <>
      Hoy hay{" "}
      {partes.map((parte, i) => (
        <span key={i}>
          {i > 0 && (i === partes.length - 1 ? " y " : ", ")}
          {parte}
        </span>
      ))}
      .
    </>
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
        "absolute -bottom-[0.1em] left-0 -z-[1] h-[0.2em] w-full text-marca-ambar",
      )}
    >
      <path
        pathLength={1}
        d="M4 16 C 48 6, 120 4, 196 12"
        stroke="currentColor"
        strokeWidth="10"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/**
 * Cuando no hay nada publicado, la portada no lo esconde: lo convierte en
 * la invitación a quien puede llenarla.
 */
function HojaEnBlanco() {
  return (
    <section className="rounded-[1.75rem] border-2 border-dashed border-border px-5 py-8 text-center sm:px-10 sm:py-12">
      <Chispas className="mx-auto size-9" />
      <h2 className="mt-4 text-[1.7rem] leading-none font-black sm:text-4xl">
        Hoy todavía no hay nada publicado
      </h2>
      <p className="mx-auto mt-3 max-w-md text-muted-foreground">
        Los negocios de {siteConfig.city.name} están empezando a llegar. ¿Tienes
        uno? Sé el primero en salir en la hoja de hoy.
      </p>
      <Link
        href="/para-negocios"
        className="pulsable mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-foreground px-6 font-extrabold text-background"
      >
        Publicar mi negocio
        <ArrowRightIcon className="size-4" aria-hidden />
      </Link>
    </section>
  );
}

/**
 * La otra mitad del producto. La plataforma no existe sin los negocios que
 * publican, y la portada es donde los ve el dueño de uno.
 */
function ParaNegocios() {
  return (
    <section className="marca-grano relative flex flex-col justify-center overflow-hidden rounded-[1.75rem] bg-primary p-6 text-primary-foreground sm:p-10">
      {/* En una tableta ocupa el ancho entero y los botones van a la
          derecha; en el ordenador comparte fila con el dorso de la hoja y
          va apilado, como en el móvil. */}
      <div className="grid gap-6 md:max-lg:grid-cols-[1.3fr_1fr] md:max-lg:items-end">
        <div>
          <p className="sello flex items-center gap-2">
            <StoreIcon className="size-4" aria-hidden />
            Para negocios de {siteConfig.city.name}
          </p>
          <h2 className="mt-3 text-[2.1rem] leading-[0.95] font-black sm:text-5xl">
            Que la ciudad sepa lo que tienes hoy.
          </h2>
          <p className="mt-3 max-w-md text-pretty opacity-80">
            Publica tus promociones y eventos, y te escriben por WhatsApp. Crear
            el perfil es gratis.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 md:max-lg:justify-end">
          <Link
            href="/mi-negocio/nuevo"
            className="pulsable inline-flex h-12 items-center gap-2 rounded-full bg-marca-tinta px-6 font-extrabold text-marca-papel"
          >
            Registrar mi negocio
            <ArrowRightIcon className="size-4" aria-hidden />
          </Link>
          <Link
            href="/para-negocios"
            className="font-extrabold underline decoration-2 underline-offset-4"
          >
            Ver planes
          </Link>
        </div>
      </div>
    </section>
  );
}

/**
 * De día o de noche en la ciudad. De seis de la tarde a cinco de la mañana
 * la pared de la hoja es de noche (`dark`): en San Miguel anochece hacia las
 * seis todo el año.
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

/** En desarrollo, `?arrancar=1` arranca la hoja aunque ya se arrancara hoy. */
async function arranqueForzado(props: PageProps<"/">): Promise<boolean> {
  if (process.env.NODE_ENV !== "development") return false;
  const { arrancar } = await props.searchParams;
  return arrancar === "1";
}
