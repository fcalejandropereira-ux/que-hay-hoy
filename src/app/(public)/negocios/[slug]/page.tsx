import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EyeIcon, MapPinIcon, StoreIcon } from "lucide-react";
import { cn } from "cn";

import { Chispas } from "@/components/brand/logo";
import { CabeceraFlotante } from "@/components/layout/cabecera-flotante";
import { Pantalla } from "@/components/layout/pantalla";
import { siteConfig } from "@/config/site";
import { env } from "@/lib/env";
import { recordEvent } from "@/features/analytics";
import { getCurrentUser } from "@/features/auth";
import {
  BusinessActions,
  BusinessContactBar,
  BusinessHoursTable,
  BusinessLinks,
  DirectionsLink,
  EstadoApertura,
  PestanasPerfil,
  VerifiedBadge,
  fichaParaBuscadores,
  getBusinessBySlug,
  type BusinessWithCategory,
} from "@/features/businesses";
import { CategoryIcon } from "@/features/categories";
import { ReportForm } from "@/features/moderation";
import {
  PostCard,
  getPublicBusinessPosts,
  ocurrenciaDeHoy,
} from "@/features/posts";
import {
  ListaDePrecios,
  ProductCard,
  getBusinessProducts,
} from "@/features/products";

export async function generateMetadata(
  props: PageProps<"/negocios/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const business = await getBusinessBySlug(slug);

  if (!business) return { title: "Negocio no encontrado" };

  const descripcion = business.description ?? business.address;
  const url = `/negocios/${business.slug}`;

  // La vista previa al compartir lleva el nombre del negocio. Antes heredaba
  // el título de la portada —«¿Qué hay hoy? — San Miguel»— en todos.
  return {
    title: business.name,
    description: descripcion,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "es_SV",
      siteName: siteConfig.name,
      url,
      title: business.name,
      description: descripcion ?? undefined,
      // Con `openGraph` propio no llega la imagen de la marca: va a mano.
      images: [
        { url: business.cover_url ?? business.logo_url ?? siteConfig.ogImage },
      ],
    },
  };
}

/**
 * El perfil de un negocio.
 *
 * Lo que se lee primero es lo que decide la visita: si está abierto, dónde
 * está y cómo escribirle. En el móvil es la pantalla de detalle de una
 * aplicación (ADR 0037): la portada a toda pantalla con volver y compartir
 * encima, el perfil en una hoja que sube sobre la foto, unas pestañas que se
 * quedan pegadas arriba —lo de hoy, el catálogo, la información— y, en la
 * barra de abajo, WhatsApp, llamar y cómo llegar, a un toque desde cualquier
 * punto del perfil.
 *
 * El catálogo se parte en dos: lo que tiene foto, en tarjetas; lo que no, en
 * la lista de precios, como la carta de una pupusería. Un hueco de foto
 * vacío por producto parecía una tienda a medio montar.
 *
 * Las publicaciones son las que ve cualquiera, lo mire quien lo mire: su
 * dueño no ve aquí sus borradores (ver `getPublicBusinessPosts`).
 */
export default async function NegocioPage(
  props: PageProps<"/negocios/[slug]">,
) {
  const { slug } = await props.params;
  const business = await getBusinessBySlug(slug);

  // RLS ya limita lo que se puede leer: si el negocio existe pero está
  // pendiente o suspendido, la consulta no devuelve nada y esto es un 404.
  if (!business) {
    notFound();
  }

  const [publicadas, products, user] = await Promise.all([
    getPublicBusinessPosts(business.id),
    getBusinessProducts(business.id),
    getCurrentUser(),
  ]);

  // Lo que ocurre hoy —el evento de esta noche, la promoción de los martes
  // si es martes— va primero, con su aviso; lo demás, de lo más nuevo a lo
  // más antiguo.
  const ahora = new Date();
  const hoy = publicadas.filter((post) => ocurrenciaDeHoy(post, ahora));
  const posts = [...hoy, ...publicadas.filter((post) => !hoy.includes(post))];
  const conFoto = products.filter((product) => product.image_url);
  const sinFoto = products.filter((product) => !product.image_url);
  const enRevision = business.status !== "approved";
  const hours = business.hours ?? [];

  // La visita se registra solo cuando el perfil es público: contabilizar la
  // vista previa que ve su propio equipo falsearía la audiencia desde el
  // primer día.
  if (!enRevision) {
    await recordEvent({ type: "business_view", businessId: business.id });
  }

  const info = (
    <InfoNegocio
      business={business}
      avisar={
        // Avisar de un problema exige tener cuenta. No es para poner
        // trabas: una denuncia anónima no se le puede pedir explicación a
        // nadie, y sin ninguna identidad detrás la cola se llena de ruido en
        // una semana.
        enRevision ? null : user ? (
          <ReportForm
            businessId={business.id}
            posts={posts.map((post) => ({ id: post.id, title: post.title }))}
          />
        ) : (
          <p className="px-1 text-sm text-muted-foreground">
            ¿Algo no cuadra en este perfil?{" "}
            <Link
              href={`/login?next=/negocios/${business.slug}`}
              className="font-bold text-foreground underline underline-offset-4"
            >
              Inicia sesión
            </Link>{" "}
            para avisarnos.
          </p>
        )
      }
    />
  );

  return (
    <Pantalla>
      {/* La ficha para Google, solo de un negocio público: la vista previa
          que ve su equipo mientras se revisa no es para los buscadores. */}
      {!enRevision && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(
              fichaParaBuscadores(business, env.siteUrl),
            ).replace(/</g, "\\u003c"),
          }}
        />
      )}

      <CabeceraFlotante
        titulo={business.name}
        volver="/negocios"
        compartir={{
          path: `/negocios/${business.slug}`,
          titulo: business.name,
          texto: `${business.name} en ¿Qué hay hoy?`,
        }}
      />

      {/* --- Portada ------------------------------------------------------
          La sube el negocio. Mientras no lo haga, el hueco es de la marca y
          no un rectángulo gris: un perfil a medio llenar tiene que parecer
          nuevo, no roto. En el móvil va a toda pantalla, por debajo de la
          barra del teléfono, y se desplaza más despacio que el resto. */}
      <div className="relative md:mx-auto md:w-full md:max-w-6xl md:px-6 md:pt-6">
        <div className="relative h-[20rem] overflow-hidden bg-secondary md:h-80 md:rounded-[2rem]">
          {business.cover_url ? (
            <Image
              src={business.cover_url}
              alt=""
              fill
              sizes="(max-width: 1152px) 100vw, 1104px"
              className="parallax-portada object-cover"
              priority
            />
          ) : (
            <PortadaVacia nombre={business.name} />
          )}
          {/* Un velo arriba para que se lean los botones del móvil. */}
          <span
            aria-hidden
            className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-marca-tinta/45 to-transparent md:hidden"
          />
          {enRevision && (
            <span className="absolute bottom-12 left-4 inline-flex items-center gap-1.5 rounded-full bg-marca-papel/90 px-3 py-1.5 text-xs font-bold text-marca-tinta backdrop-blur md:top-4 md:bottom-auto">
              <EyeIcon className="size-3.5" aria-hidden />
              Vista previa · solo tu equipo la ve
            </span>
          )}
        </div>
        <span
          aria-hidden
          data-fin-portada
          className="absolute bottom-6 left-0 h-px w-full"
        />
      </div>

      {/* --- La hoja del perfil ------------------------------------------- */}
      <div className="relative z-10 -mt-7 rounded-t-[2rem] bg-background md:mt-0 md:rounded-none">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="grid gap-x-12 lg:grid-cols-[minmax(0,1fr)_21rem]">
            <div className="min-w-0">
              {/* --- Quién es -------------------------------------------- */}
              <LogoNegocio
                business={business}
                className="-mt-12 size-24 rounded-[1.6rem] shadow-tarjeta ring-4 ring-background sm:-mt-16 sm:size-32"
              />

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {business.category && (
                  <Link
                    href={`/categorias/${business.category.slug}`}
                    className="pulsable inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-sm font-bold transition-colors hover:bg-primary"
                  >
                    <CategoryIcon
                      name={business.category.icon}
                      className="size-3.5"
                    />
                    {business.category.name}
                  </Link>
                )}
                {business.is_verified && <VerifiedBadge />}
              </div>

              <h1
                data-titulo={business.name}
                className="mt-3 text-[2.4rem] leading-[0.95] font-black tracking-[-0.035em] sm:text-6xl"
              >
                {business.name}
              </h1>

              <div className="mt-3 grid gap-1.5">
                <EstadoApertura tramos={hours} className="text-base" />
                <p className="flex items-start gap-1.5 text-muted-foreground">
                  <MapPinIcon className="mt-1 size-4 shrink-0" aria-hidden />
                  <span>{business.address}</span>
                </p>
              </div>

              {business.description && (
                <p className="mt-5 max-w-2xl text-[1.05rem] whitespace-pre-line">
                  {business.description}
                </p>
              )}

              {/* En el móvil las acciones viven en la barra de abajo. */}
              <BusinessActions
                business={business}
                className="mt-7 hidden md:flex"
              />

              <PestanasPerfil
                className="mt-7"
                secciones={[
                  { id: "hoy", label: "Hoy", n: posts.length },
                  { id: "catalogo", label: "Catálogo", n: products.length },
                  { id: "info", label: "Información", soloMovil: true },
                ]}
              />

              {/* --- Lo de hoy ------------------------------------------- */}
              <section id="hoy" className="scroll-mt-32 pt-7">
                <h2 className="text-[1.6rem] leading-none font-black sm:text-3xl">
                  Lo que hay hoy
                </h2>
                {posts.length > 0 ? (
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {posts.map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        slug={business.slug}
                        whatsapp={business.whatsapp}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 rounded-[1.6rem] border-2 border-dashed border-border px-6 py-8 text-center text-muted-foreground">
                    {business.name} no tiene nada vigente en este momento.
                    Vuelve pronto: lo nuevo aparece aquí en cuanto se publica.
                  </p>
                )}
              </section>

              {/* --- Catálogo -------------------------------------------- */}
              {products.length > 0 && (
                <section id="catalogo" className="scroll-mt-32 pt-12">
                  <h2 className="text-[1.6rem] leading-none font-black sm:text-3xl">
                    Catálogo
                  </h2>
                  <p className="mt-1.5 text-[0.95rem] text-muted-foreground">
                    {products.length}{" "}
                    {products.length === 1 ? "producto" : "productos"}.
                  </p>
                  {conFoto.length > 0 && (
                    <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                      {conFoto.map((product) => (
                        <ProductCard key={product.id} product={product} />
                      ))}
                    </div>
                  )}
                  <ListaDePrecios
                    productos={sinFoto}
                    titulo={
                      conFoto.length > 0 ? "Y además" : "Lista de precios"
                    }
                    className="mt-5"
                  />
                </section>
              )}

              {/* --- Información (en el móvil; al lado en el ordenador) --- */}
              <section id="info" className="scroll-mt-32 pt-12 lg:hidden">
                <h2 className="text-[1.6rem] leading-none font-black">
                  Información
                </h2>
                <div className="mt-5">{info}</div>
              </section>
            </div>

            <aside className="hidden content-start gap-5 lg:sticky lg:top-24 lg:grid lg:pt-8">
              {info}
            </aside>
          </div>
        </div>
      </div>

      <BusinessContactBar business={business} />
    </Pantalla>
  );
}

function InfoNegocio({
  business,
  avisar,
}: {
  business: BusinessWithCategory;
  avisar: React.ReactNode;
}) {
  const hours = business.hours ?? [];

  return (
    <div className="grid gap-4">
      <section className="rounded-[1.6rem] bg-card p-5 text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset">
        <h3 className="text-lg font-black">Horario</h3>
        <EstadoApertura tramos={hours} className="mt-1" />
        <div className="-mx-2 mt-4">
          <BusinessHoursTable hours={hours} />
        </div>
      </section>

      <section className="rounded-[1.6rem] bg-card p-5 text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset">
        <h3 className="text-lg font-black">Dónde está</h3>
        <p className="mt-2 text-sm text-muted-foreground">{business.address}</p>
        <DirectionsLink business={business} className="mt-4" />
        <div className="-mx-2 mt-3">
          <BusinessLinks business={business} />
        </div>
      </section>

      {avisar}
    </div>
  );
}

function LogoNegocio({
  business,
  className,
}: {
  business: BusinessWithCategory;
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-card", className)}>
      {business.logo_url ? (
        <Image
          src={business.logo_url}
          alt=""
          fill
          sizes="128px"
          className="object-cover"
          priority
        />
      ) : (
        <div className="flex size-full items-center justify-center bg-accent text-marca-brasa">
          <StoreIcon className="size-9" aria-hidden />
        </div>
      )}
    </div>
  );
}

/**
 * La portada de quien todavía no subió foto: el ámbar de la marca con la
 * inicial del negocio en grande, recortada, y las chispas. Parece hecha a
 * propósito, porque lo está.
 */
function PortadaVacia({ nombre }: { nombre: string }) {
  return (
    <div className="marca-grano relative size-full overflow-hidden bg-marca-ambar text-marca-tinta">
      <span
        aria-hidden
        className="absolute -right-6 -bottom-24 font-display text-[18rem] leading-none font-black tracking-tighter opacity-15 select-none md:right-10"
      >
        {nombre.trim().charAt(0).toUpperCase()}
      </span>
      <Chispas className="absolute top-20 right-8 size-14 md:top-8" />
    </div>
  );
}
