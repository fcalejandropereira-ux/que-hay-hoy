import Image from "next/image";
import Link from "next/link";

import {
  CalendarIcon,
  CalendarPlusIcon,
  MessageCircleIcon,
  RepeatIcon,
  StoreIcon,
} from "lucide-react";
import { cn } from "cn";

import { Chispas } from "@/components/brand/logo";
import { ShareButton } from "@/components/share/share-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { VerifiedBadge } from "@/features/businesses/components/business-status-badge";
import { ContactLink } from "@/features/businesses/components/contact-link";
import type { BusinessRef } from "@/features/businesses/types";
import { mensajeAlNegocio, whatsappUrl } from "@/features/businesses/utils";
import { formatPrice } from "@/features/products/utils";
import { PromotionDetails } from "@/features/promotions/components/promotion-details";
import type { Promotion } from "@/features/promotions/types";
import { discountBadge } from "@/features/promotions/utils";
import {
  cityDayRange,
  formatDateTime,
  formatTime,
  haceCuanto,
} from "@/lib/datetime";

import { cuandoEs, diasDeLaSemana, ocurrenciaDeHoy } from "../agenda";
import type { PostWithProduct } from "../types";
import { POST_TYPE_LABEL, endsToday, tiempoRestante } from "../utils";
import { Countdown } from "./countdown";
import { Momento } from "./momento";

/**
 * Publicación.
 *
 * En un feed se le pasa `business` y la tarjeta se firma sola: lleva el
 * negocio arriba y el título entero es un enlace a su perfil, donde la
 * publicación tiene su ancla (`#p-…`). En el perfil del negocio va sin firma,
 * porque ya se sabe de quién es, y con el texto completo.
 *
 * Lo que se dice abajo no es cuándo se publicó sino **cuándo es y hasta
 * cuándo dura**: es lo que decide si merece la pena salir de casa. Lo que
 * ocurre hoy lleva el aviso en vivo («Empieza en 1 hora»), y lo que tiene
 * día y hora, un botón para llevárselo al calendario del teléfono.
 */
export function PostCard({
  post,
  business,
  slug,
  whatsapp,
  className,
}: {
  post: PostWithProduct & { promotion?: Promotion | null };
  business?: (BusinessRef & { whatsapp?: string | null }) | null;
  /** El slug del negocio, para el ancla y para compartir desde su perfil. */
  slug?: string;
  /** En el perfil, el WhatsApp del negocio; en un feed llega con `business`. */
  whatsapp?: string | null;
  className?: string;
}) {
  const numeroWhatsapp = business?.whatsapp ?? whatsapp ?? null;
  const promotion = post.promotion ?? null;
  const oferta = promotion ? discountBadge(promotion) : null;
  // El día se calcula en hora de la ciudad, no en la del servidor.
  const acabaHoy = endsToday(post, cityDayRange().end);
  const slugNegocio = business?.slug ?? slug;
  const pagina = slugNegocio ? `/negocios/${slugNegocio}/${post.id}` : null;
  const enFeed = Boolean(business);
  const ahora = new Date();
  const enAgenda = post.schedule !== "range";

  return (
    <article
      id={`p-${post.id}`}
      className={cn(
        "tarjeta-marca group relative flex scroll-mt-24 flex-col overflow-hidden rounded-[1.6rem] bg-card text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset",
        enFeed && "pulsable",
        className,
      )}
    >
      {post.image_url ? (
        <div className="relative m-1.5 mb-0 aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-muted">
          <Image
            src={post.image_url}
            // La foto es el anuncio: dice algo que el texto no dice. Su
            // nombre es el título, para un lector de pantalla y para Google
            // Imágenes. Los logos sí son decorativos: el nombre va al lado.
            alt={post.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 420px"
            className="object-cover transition-transform duration-700 ease-salida group-hover:scale-[1.04] motion-reduce:transition-none"
          />
          <span className="absolute top-2.5 left-2.5 rounded-full bg-marca-papel/90 px-2.5 py-1 text-xs font-extrabold text-marca-tinta backdrop-blur">
            {POST_TYPE_LABEL[post.type]}
          </span>
          {oferta && (
            <span className="etiqueta etiqueta-grande absolute right-3 bottom-3">
              {oferta}
            </span>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
          <Badge variant="secondary" className="font-extrabold">
            {POST_TYPE_LABEL[post.type]}
          </Badge>
          {oferta && <span className="etiqueta">{oferta}</span>}
        </div>
      )}

      <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
        {business && (
          <Link
            href={`/negocios/${business.slug}`}
            transitionTypes={["avanza"]}
            className="relative z-10 flex w-fit max-w-full items-center gap-2 text-sm font-bold hover:text-brasa-texto"
          >
            <span className="relative size-7 shrink-0 overflow-hidden rounded-full bg-accent ring-1 ring-border">
              {business.logo_url ? (
                <Image
                  src={business.logo_url}
                  alt=""
                  fill
                  sizes="28px"
                  className="object-cover"
                />
              ) : (
                <span className="flex size-full items-center justify-center text-marca-brasa">
                  <StoreIcon className="size-3.5" aria-hidden />
                </span>
              )}
            </span>
            <span className="truncate">{business.name}</span>
            {business.is_verified && <VerifiedBadge compacto />}
          </Link>
        )}

        <h3 className="text-[1.3rem] leading-[1.1] font-black text-balance">
          {enFeed && pagina ? (
            <Link
              href={pagina}
              transitionTypes={["avanza"]}
              className="enlace-tarjeta outline-none"
            >
              {post.title}
            </Link>
          ) : (
            post.title
          )}
        </h3>

        {post.body && (
          <p
            className={cn(
              "text-[0.95rem] whitespace-pre-line text-muted-foreground",
              enFeed && "line-clamp-3",
            )}
          >
            {post.body}
          </p>
        )}

        {post.product && (
          <div className="flex items-center gap-3 rounded-2xl bg-secondary/70 p-2.5">
            {post.product.image_url && (
              <div className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-muted">
                <Image
                  src={post.product.image_url}
                  alt=""
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {post.product.name}
              </p>
              {formatPrice(post.product.price) && (
                <p className="font-display text-base font-black">
                  {formatPrice(post.product.price)}
                </p>
              )}
            </div>
          </div>
        )}

        {promotion && <PromotionDetails promotion={promotion} />}

        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <Vigencia post={post} acabaHoy={acabaHoy} ahora={ahora} />

          {pagina && (
            <div className="relative z-10 -mr-1.5 flex shrink-0 items-center">
              {enAgenda && (
                // Un enlace normal, no `Link`: es un archivo, no una página, y
                // el iPhone lo abre con «Añadir al calendario».
                <a
                  href={`/api/calendario/${post.id}`}
                  rel="nofollow"
                  aria-label="Añadir a mi calendario"
                  title="Añadir a mi calendario"
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "icon" }),
                    "rounded-full",
                  )}
                >
                  <CalendarPlusIcon aria-hidden />
                </a>
              )}
              <ShareButton
                path={pagina}
                titulo={post.title}
                texto={
                  business
                    ? `${post.title} — ${business.name}, en ¿Qué hay hoy?`
                    : `${post.title}, en ¿Qué hay hoy?`
                }
                soloIcono
                variant="ghost"
                size="icon"
                etiqueta="Compartir publicación"
                className="shrink-0 rounded-full"
              />
            </div>
          )}
        </div>

        {/* Por encima del enlace que cubre la tarjeta, como los iconos. El
            mensaje nombra la publicación: el negocio sabe qué le piden y de
            dónde viene quien escribe (`mensajeAlNegocio`). */}
        {numeroWhatsapp && (
          <ContactLink
            businessId={post.business_id}
            method="whatsapp"
            href={whatsappUrl(numeroWhatsapp, mensajeAlNegocio(post))}
            target="_blank"
            rel="noopener noreferrer"
            className="pulsable relative z-10 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-secondary text-sm font-extrabold transition-colors hover:bg-accent"
          >
            <MessageCircleIcon className="size-4" aria-hidden />
            Preguntar por WhatsApp
          </ContactLink>
        )}
      </div>
    </article>
  );
}

function Vigencia({
  post,
  acabaHoy,
  ahora,
}: {
  post: PostWithProduct;
  acabaHoy: boolean;
  ahora: Date;
}) {
  // Lo que es de un día o de cada semana se dice por cuándo ocurre, no por
  // cuándo deja de verse (ADR 0030).
  if (post.schedule !== "range") {
    const cada =
      post.schedule === "weekly" && post.weekdays
        ? diasDeLaSemana(post.weekdays)
        : null;
    const ocurrencia = ocurrenciaDeHoy(post, ahora);

    if (ocurrencia) {
      return (
        <Momento
          ocurrencia={ocurrencia}
          ahora={ahora.toISOString()}
          cada={cada}
        />
      );
    }

    const cuando = cuandoEs(post, ahora);
    if (cuando) {
      const Icono = post.schedule === "weekly" ? RepeatIcon : CalendarIcon;
      return (
        <p className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Icono className="size-3.5 shrink-0" aria-hidden />
          {cuando}
        </p>
      );
    }
  }

  if (acabaHoy && post.ends_at) {
    return (
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <Badge variant="hoy" className="h-7 px-2.5">
          <Chispas className="marca-latido size-3.5 [&_path]:stroke-white dark:[&_path]:stroke-marca-tinta" />
          <Countdown
            hasta={post.ends_at}
            inicial={tiempoRestante(post.ends_at)}
          />
        </Badge>
        <span className="text-xs text-muted-foreground">
          a las {formatTime(post.ends_at)}
        </span>
      </div>
    );
  }

  if (post.type === "event") {
    return (
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <CalendarIcon className="size-3.5" aria-hidden />
        {post.ends_at
          ? `Hasta el ${formatDateTime(post.ends_at)}`
          : `Desde el ${formatDateTime(post.starts_at)}`}
      </p>
    );
  }

  return (
    <p className="text-xs text-muted-foreground">
      {post.ends_at
        ? `Hasta el ${formatDateTime(post.ends_at)}`
        : `Publicado ${haceCuanto(post.starts_at)}`}
    </p>
  );
}
