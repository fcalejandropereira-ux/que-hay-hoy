import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

import {
  ArrowRightIcon,
  CalendarIcon,
  CalendarPlusIcon,
  ChevronRightIcon,
  MessageCircleIcon,
  StoreIcon,
} from "lucide-react";
import { cn } from "cn";
import { z } from "zod";

import { Chispas } from "@/components/brand/logo";
import { CabeceraFlotante } from "@/components/layout/cabecera-flotante";
import { Pantalla } from "@/components/layout/pantalla";
import { ShareButton } from "@/components/share/share-button";
import { siteConfig } from "@/config/site";
import { VerifiedBadge, getBusinessBySlug } from "@/features/businesses";
import { formatTime } from "@/features/businesses/utils";
import { ContactLink } from "@/features/businesses/components/contact-link";
import { mensajeAlNegocio, whatsappUrl } from "@/features/businesses/utils";
import {
  POST_TYPE_LABEL,
  cuandoEs,
  diasDeLaSemana,
  getPublicPost,
  horaDe,
  ocurrenciaDeHoy,
  type FeedPost,
} from "@/features/posts";
import { Momento } from "@/features/posts/components/momento";
import { formatPrice } from "@/features/products";
import { PromotionDetails } from "@/features/promotions/components/promotion-details";
import { discountBadge } from "@/features/promotions/utils";
import { formatDateTime } from "@/lib/datetime";

/**
 * La página de una publicación: la que se comparte, y a la que lleva cada
 * tarjeta de la web.
 *
 * Existe por la vista previa. Compartir llevaba al perfil del negocio con un
 * ancla, y WhatsApp enseñaba la portada del negocio en vez de la promoción:
 * quien recibía «2x1 hoy» veía una foto de la fachada. Aquí el título, la
 * foto y el cuándo de la vista previa son los de la publicación.
 *
 * En el móvil es una pantalla de detalle (ADR 0037): la foto arriba a toda
 * pantalla, la hoja que sube encima con el qué, el cuándo —en grande y con
 * su aviso en vivo— y la letra pequeña, y abajo la barra con lo que se hace
 * después de leerla: preguntar por WhatsApp, llevárselo al calendario y
 * pasárselo a alguien.
 *
 * Un enlace compartido vive más que la publicación. Si ya terminó (o la
 * retiraron), la página no es un 404: dice que se acabó y manda al negocio,
 * que seguramente tiene otra cosa hoy.
 */

/** La publicación, si el id es válido y sigue vigente. */
async function leer(id: string) {
  return z.uuid().safeParse(id).success ? getPublicPost(id) : null;
}

export async function generateMetadata(
  props: PageProps<"/negocios/[slug]/[id]">,
): Promise<Metadata> {
  const { slug, id } = await props.params;
  const post = await leer(id);

  if (!post?.business) {
    const business = await getBusinessBySlug(slug);
    return {
      title: business ? `Ya terminó · ${business.name}` : "No encontrada",
      robots: { index: false },
    };
  }

  const titulo = `${post.title} · ${post.business.name}`;
  const descripcion = [cuandoEs(post), post.body]
    .filter(Boolean)
    .join(" — ")
    .slice(0, 200);
  const imagen =
    post.image_url ??
    post.product?.image_url ??
    post.business.logo_url ??
    siteConfig.ogImage;
  const url = `/negocios/${post.business.slug}/${post.id}`;

  return {
    title: titulo,
    description: descripcion || undefined,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      locale: "es_SV",
      siteName: siteConfig.name,
      url,
      title: titulo,
      description: descripcion || undefined,
      // Poner `openGraph` aquí tapa la imagen de la marca que pone
      // `app/opengraph-image.png`, así que va siempre una, la de la marca
      // como último recurso.
      images: [{ url: imagen }],
    },
  };
}

export default async function PublicacionPage(
  props: PageProps<"/negocios/[slug]/[id]">,
) {
  const { slug, id } = await props.params;
  const post = await leer(id);

  if (post?.business && post.business.slug !== slug) {
    // El negocio cambió de dirección después de compartirse el enlace.
    permanentRedirect(`/negocios/${post.business.slug}/${post.id}`);
  }

  if (!post?.business) {
    const business = await getBusinessBySlug(slug);
    if (!business || business.status !== "approved") notFound();

    return (
      <Pantalla className="items-center justify-center px-4 py-16 text-center">
        <Chispas className="size-10" />
        <h1 className="mt-5 text-[2.2rem] leading-none font-black sm:text-5xl">
          Esta publicación ya terminó
        </h1>
        <p className="mt-3 max-w-sm text-lg text-muted-foreground">
          Lo que tiene hoy {business.name} está en su perfil.
        </p>
        <Link
          href={`/negocios/${business.slug}`}
          className="pulsable mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-extrabold text-primary-foreground"
        >
          Ver {business.name}
          <ArrowRightIcon className="size-4" aria-hidden />
        </Link>
      </Pantalla>
    );
  }

  const business = post.business;
  const ahora = new Date();
  const ocurrencia = ocurrenciaDeHoy(post, ahora);
  const cuando = cuandoEs(post, ahora);
  const oferta = post.promotion ? discountBadge(post.promotion) : null;
  const ruta = `/negocios/${business.slug}/${post.id}`;
  const compartir = {
    path: ruta,
    titulo: post.title,
    texto: `${post.title} — ${business.name}, en ¿Qué hay hoy?`,
  };
  const enAgenda = post.schedule !== "range";
  const cada =
    post.schedule === "weekly" && post.weekdays
      ? diasDeLaSemana(post.weekdays)
      : null;
  // El rótulo del cartel de un evento sin foto: el día y la hora, en grande.
  const rotulo =
    post.type === "event" && post.time_start
      ? {
          dia: ocurrencia ? "Hoy" : (cada ?? cuando?.split(" · ")[0] ?? ""),
          hora: formatTime(post.time_start),
        }
      : null;

  return (
    <Pantalla>
      <CabeceraFlotante
        titulo={post.title}
        volver={`/negocios/${business.slug}`}
        compartir={compartir}
      />

      <div className="mx-auto w-full max-w-5xl md:grid md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:gap-10 md:px-6 md:pt-8">
        {/* --- La foto, o el cartel ---------------------------------------- */}
        <div className="relative md:self-start">
          <Portada post={post} oferta={oferta} rotulo={rotulo} />
          <span
            aria-hidden
            data-fin-portada
            className="absolute bottom-6 left-0 h-px w-full"
          />
        </div>

        {/* --- La hoja --------------------------------------------------- */}
        <article className="relative z-10 -mt-7 rounded-t-[2rem] bg-background px-4 pt-6 sm:px-6 md:mt-0 md:rounded-none md:px-0 md:pt-2">
          <Link
            href={`/negocios/${business.slug}`}
            transitionTypes={["vuelve"]}
            className="pulsable group flex w-fit max-w-full items-center gap-2.5 rounded-full bg-card py-1.5 pr-3 pl-1.5 shadow-tarjeta ring-1 ring-border/60 ring-inset"
          >
            <span className="relative size-8 shrink-0 overflow-hidden rounded-full bg-accent">
              {business.logo_url ? (
                <Image
                  src={business.logo_url}
                  alt=""
                  fill
                  sizes="32px"
                  className="object-cover"
                />
              ) : (
                <span className="flex size-full items-center justify-center text-marca-brasa">
                  <StoreIcon className="size-4" aria-hidden />
                </span>
              )}
            </span>
            <span className="truncate text-sm font-extrabold">
              {business.name}
            </span>
            {business.is_verified && <VerifiedBadge compacto />}
            <ChevronRightIcon
              className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>

          <p className="sello mt-5 text-muted-foreground">
            {POST_TYPE_LABEL[post.type]}
          </p>
          <h1
            data-titulo={post.title}
            className="mt-1.5 text-[2.3rem] leading-[0.95] font-black tracking-[-0.035em] sm:text-5xl"
          >
            {post.title}
          </h1>

          {/* --- Cuándo ------------------------------------------------- */}
          <div className="mt-5 rounded-[1.5rem] bg-card p-4 text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset">
            {ocurrencia ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-bold text-muted-foreground">
                    {cada ?? "Hoy"}
                  </p>
                  <Momento
                    ocurrencia={ocurrencia}
                    ahora={ahora.toISOString()}
                    compacto
                  />
                </div>
                <p className="mt-1.5 font-display text-[1.7rem] leading-none font-black tabular-nums">
                  {ocurrencia.todoElDia
                    ? "Todo el día"
                    : `${horaDe(ocurrencia.inicio)} – ${horaDe(ocurrencia.fin)}`}
                </p>
              </>
            ) : (
              <p className="flex items-center gap-2.5 font-display text-lg leading-tight font-black">
                <CalendarIcon
                  className="size-5 shrink-0 text-marca-brasa"
                  aria-hidden
                />
                {cuando ??
                  (post.ends_at
                    ? `Hasta el ${formatDateTime(post.ends_at)}`
                    : "Vigente")}
              </p>
            )}
          </div>

          {post.body && (
            <p className="mt-5 text-[1.05rem] whitespace-pre-line">
              {post.body}
            </p>
          )}

          {post.product && <Producto post={post} />}

          {post.promotion && (
            <div className="mt-5">
              <PromotionDetails promotion={post.promotion} />
            </div>
          )}

          {/* --- Acciones en el ordenador; en el móvil, la barra ------- */}
          <div className="mt-7 hidden flex-wrap gap-2 md:flex">
            {business.whatsapp && (
              <ContactLink
                businessId={business.id}
                method="whatsapp"
                href={whatsappUrl(business.whatsapp, mensajeAlNegocio(post))}
                target="_blank"
                rel="noopener noreferrer"
                className="pulsable inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-extrabold text-primary-foreground"
              >
                <MessageCircleIcon className="size-5" aria-hidden />
                Preguntar por WhatsApp
              </ContactLink>
            )}
            {enAgenda && (
              <a
                href={`/api/calendario/${post.id}`}
                rel="nofollow"
                className="pulsable inline-flex h-12 items-center gap-2 rounded-full bg-card px-5 font-extrabold ring-1 ring-border ring-inset"
              >
                <CalendarPlusIcon className="size-5" aria-hidden />A mi
                calendario
              </a>
            )}
            <ShareButton {...compartir} size="lg" className="rounded-full" />
          </div>

          <Link
            href="/"
            className="mt-10 flex items-center gap-2 font-extrabold hover:text-brasa-texto"
          >
            <Chispas className="size-4" />
            Qué más hay hoy en {siteConfig.city.name}
            <ArrowRightIcon className="size-4" aria-hidden />
          </Link>
        </article>
      </div>

      {/* --- La barra de abajo del móvil ---------------------------------- */}
      <div
        data-barra-acciones
        data-no-imprimir
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 md:hidden"
      >
        <div className="dark mx-auto flex max-w-md items-center gap-2 rounded-[1.75rem] bg-background p-2 text-foreground shadow-flotante">
          {business.whatsapp ? (
            <ContactLink
              businessId={business.id}
              method="whatsapp"
              href={whatsappUrl(business.whatsapp, mensajeAlNegocio(post))}
              target="_blank"
              rel="noopener noreferrer"
              className="pulsable flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-[1.35rem] bg-primary px-4 font-extrabold text-primary-foreground"
            >
              <MessageCircleIcon className="size-5 shrink-0" aria-hidden />
              <span className="truncate">Preguntar por WhatsApp</span>
            </ContactLink>
          ) : (
            <Link
              href={`/negocios/${business.slug}`}
              className="pulsable flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-[1.35rem] bg-primary px-4 font-extrabold text-primary-foreground"
            >
              <span className="truncate">Ver {business.name}</span>
            </Link>
          )}
          {enAgenda && (
            <a
              href={`/api/calendario/${post.id}`}
              rel="nofollow"
              aria-label="Añadir a mi calendario"
              title="Añadir a mi calendario"
              className="pulsable flex size-12 shrink-0 items-center justify-center rounded-[1.35rem] bg-card text-card-foreground"
            >
              <CalendarPlusIcon className="size-5" aria-hidden />
            </a>
          )}
        </div>
      </div>
    </Pantalla>
  );
}

/**
 * La foto de la publicación, a toda pantalla en el móvil. Sin foto, un
 * cartel del color de lo que es —ámbar para una oferta, tinta para un
 * evento— con la etiqueta o las chispas: la publicación no parece rota.
 */
function Portada({
  post,
  oferta,
  rotulo,
}: {
  post: FeedPost;
  oferta: string | null;
  rotulo: { dia: string; hora: string } | null;
}) {
  if (post.image_url) {
    return (
      <div className="relative aspect-[4/5] max-h-[68vh] w-full overflow-hidden bg-muted md:aspect-square md:max-h-none md:rounded-[2rem]">
        <Image
          src={post.image_url}
          alt={post.title}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 520px"
          className="parallax-portada object-cover"
        />
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-marca-tinta/45 to-transparent md:hidden"
        />
        {oferta && (
          <span className="etiqueta etiqueta-grande absolute right-4 bottom-12 md:bottom-5">
            {oferta}
          </span>
        )}
      </div>
    );
  }

  const tinta = post.type === "event";
  return (
    <div
      className={cn(
        "marca-grano relative flex aspect-[5/4] w-full items-end overflow-hidden p-6 pb-14 md:aspect-square md:rounded-[2rem] md:pb-6",
        tinta
          ? "bg-marca-tinta text-marca-papel"
          : "bg-marca-ambar text-marca-tinta",
      )}
    >
      <Chispas className="absolute top-16 right-6 size-24 md:top-6" />
      {rotulo ? (
        <p className="font-display leading-none font-black">
          <span className="block text-2xl text-marca-ambar">{rotulo.dia}</span>
          <span className="mt-1 block text-[clamp(3.5rem,19vw,6rem)] tracking-[-0.05em] tabular-nums">
            {rotulo.hora}
          </span>
        </p>
      ) : oferta ? (
        <span className="etiqueta etiqueta-grande text-3xl">{oferta}</span>
      ) : (
        <span className="font-display text-2xl leading-none font-black opacity-80">
          {POST_TYPE_LABEL[post.type]}
        </span>
      )}
    </div>
  );
}

function Producto({ post }: { post: FeedPost }) {
  if (!post.product) return null;
  const precio = formatPrice(post.product.price);

  return (
    <div className="mt-5 flex items-center gap-3 rounded-[1.5rem] bg-secondary/70 p-3">
      {post.product.image_url && (
        <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-muted">
          <Image
            src={post.product.image_url}
            alt=""
            fill
            sizes="64px"
            className="object-cover"
          />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{post.product.name}</p>
        {precio && (
          <p className="font-display text-xl font-black tabular-nums">
            {precio}
          </p>
        )}
      </div>
    </div>
  );
}
