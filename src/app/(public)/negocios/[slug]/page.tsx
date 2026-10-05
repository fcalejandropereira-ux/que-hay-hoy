import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EyeIcon, MapPinIcon, StoreIcon } from "lucide-react";

import { Chispas } from "@/components/brand/logo";
import { SectionTitle } from "@/components/brand/section-title";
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
  VerifiedBadge,
  fichaParaBuscadores,
  getBusinessBySlug,
} from "@/features/businesses";
import { CategoryIcon } from "@/features/categories";
import { ReportForm } from "@/features/moderation";
import {
  PostCard,
  getPublicBusinessPosts,
  ocurrenciaDeHoy,
} from "@/features/posts";
import { ProductCard, getBusinessProducts } from "@/features/products";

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
 * está y cómo escribirle. Por eso el estado va bajo el nombre y, en el móvil,
 * WhatsApp, llamar y cómo llegar viven en una barra fija abajo, a un toque
 * desde cualquier punto del perfil (ADR 0027).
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
  const enRevision = business.status !== "approved";
  const hours = business.hours ?? [];

  // La visita se registra solo cuando el perfil es público: contabilizar la
  // vista previa que ve su propio equipo falsearía la audiencia desde el
  // primer día.
  if (!enRevision) {
    await recordEvent({ type: "business_view", businessId: business.id });
  }

  return (
    <div>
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

      {/* --- Portada ------------------------------------------------------
          La sube el negocio. Mientras no lo haga, el hueco es de la marca y
          no un rectángulo gris: un perfil a medio llenar tiene que parecer
          nuevo, no roto. */}
      <div className="mx-auto w-full max-w-6xl sm:px-6 sm:pt-6">
        <div className="relative h-52 overflow-hidden bg-secondary sm:h-80 sm:rounded-[2rem]">
          {business.cover_url ? (
            <Image
              src={business.cover_url}
              alt=""
              fill
              sizes="(max-width: 1152px) 100vw, 1104px"
              className="object-cover"
              priority
            />
          ) : (
            <div className="marca-sol marca-grano size-full">
              <Chispas className="absolute top-6 right-7 size-10 opacity-70" />
            </div>
          )}
          {enRevision && (
            <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-background/90 px-3 py-1.5 text-xs font-semibold backdrop-blur">
              <EyeIcon className="size-3.5" aria-hidden />
              Vista previa · solo tu equipo la ve
            </span>
          )}
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0">
            {/* --- Quién es ------------------------------------------------ */}
            <div className="relative -mt-12 size-24 overflow-hidden rounded-3xl bg-card shadow-lg ring-4 ring-background sm:-mt-16 sm:size-32">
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

            <div className="mt-5 flex flex-wrap items-center gap-2">
              {business.category && (
                <Link
                  href={`/categorias/${business.category.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-sm font-semibold transition-colors hover:bg-primary"
                >
                  <CategoryIcon
                    name={business.category.icon}
                    className="size-3.5 text-marca-brasa"
                  />
                  {business.category.name}
                </Link>
              )}
              {business.is_verified && <VerifiedBadge />}
            </div>

            <h1 className="mt-3 text-4xl leading-[1.02] font-black tracking-tight text-balance sm:text-6xl">
              {business.name}
            </h1>

            <div className="mt-4 grid gap-2">
              <EstadoApertura tramos={hours} className="text-base" />
              <p className="flex items-start gap-2 text-muted-foreground">
                <MapPinIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>{business.address}</span>
              </p>
            </div>

            {business.description && (
              <p className="mt-6 max-w-2xl text-lg text-pretty whitespace-pre-line">
                {business.description}
              </p>
            )}

            {/* En el móvil las acciones viven en la barra de abajo. */}
            <BusinessActions
              business={business}
              className="mt-7 hidden sm:flex"
            />

            {/* --- Lo de hoy ----------------------------------------------- */}
            <section className="mt-14">
              <SectionTitle
                titulo="Lo que hay hoy"
                lead="Lo de hoy primero, y lo que ya tiene anunciado."
              />
              {posts.length > 0 ? (
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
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
                <p className="mt-6 rounded-3xl border border-dashed border-border px-6 py-10 text-center text-muted-foreground">
                  {business.name} no tiene nada vigente en este momento. Vuelve
                  pronto: lo nuevo aparece aquí en cuanto se publica.
                </p>
              )}
            </section>

            {products.length > 0 && (
              <section className="mt-14">
                <SectionTitle
                  titulo="Catálogo"
                  lead={`${products.length} ${products.length === 1 ? "producto" : "productos"}.`}
                />
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* --- Lateral: cuándo, dónde y lo demás ------------------------- */}
          <aside className="grid content-start gap-5 lg:sticky lg:top-24 lg:pt-8">
            <section className="rounded-3xl border border-border bg-card p-5">
              <h2 className="text-lg font-extrabold">Horario</h2>
              <EstadoApertura tramos={hours} className="mt-1" />
              <div className="-mx-2 mt-4">
                <BusinessHoursTable hours={hours} />
              </div>
            </section>

            <section className="rounded-3xl border border-border bg-card p-5">
              <h2 className="text-lg font-extrabold">Dónde está</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {business.address}
              </p>
              <DirectionsLink business={business} className="mt-4" />
              <div className="-mx-2 mt-4">
                <BusinessLinks business={business} />
              </div>
            </section>

            {/*
              Avisar de un problema exige tener cuenta. No es para poner
              trabas: una denuncia anónima no se le puede pedir explicación a
              nadie, y sin ninguna identidad detrás la cola se llena de ruido
              en una semana.
            */}
            {!enRevision &&
              (user ? (
                <ReportForm
                  businessId={business.id}
                  posts={posts.map((post) => ({
                    id: post.id,
                    title: post.title,
                  }))}
                />
              ) : (
                <p className="px-1 text-sm text-muted-foreground">
                  ¿Algo no cuadra en este perfil?{" "}
                  <Link
                    href={`/login?next=/negocios/${business.slug}`}
                    className="font-medium text-foreground underline underline-offset-4"
                  >
                    Inicia sesión
                  </Link>{" "}
                  para avisarnos.
                </p>
              ))}
          </aside>
        </div>
      </div>

      <BusinessContactBar business={business} />
    </div>
  );
}
