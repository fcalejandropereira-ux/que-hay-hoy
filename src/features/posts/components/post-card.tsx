import Image from "next/image";
import Link from "next/link";

import { CalendarIcon, StoreIcon } from "lucide-react";
import { cn } from "cn";

import { Chispas } from "@/components/brand/logo";
import { ShareButton } from "@/components/share/share-button";
import { Badge } from "@/components/ui/badge";
import { VerifiedBadge } from "@/features/businesses/components/business-status-badge";
import type { BusinessRef } from "@/features/businesses/types";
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

import type { PostWithProduct } from "../types";
import { POST_TYPE_LABEL, endsToday, tiempoRestante } from "../utils";
import { Countdown } from "./countdown";

/**
 * Publicación.
 *
 * En un feed se le pasa `business` y la tarjeta se firma sola: lleva el
 * negocio arriba y el título entero es un enlace a su perfil, donde la
 * publicación tiene su ancla (`#p-…`). En el perfil del negocio va sin firma,
 * porque ya se sabe de quién es, y con el texto completo.
 *
 * Lo que se dice abajo no es cuándo se publicó sino **hasta cuándo dura**:
 * es lo que decide si merece la pena salir de casa.
 */
export function PostCard({
  post,
  business,
  slug,
  className,
}: {
  post: PostWithProduct & { promotion?: Promotion | null };
  business?: BusinessRef | null;
  /** El slug del negocio, para el ancla y para compartir desde su perfil. */
  slug?: string;
  className?: string;
}) {
  const promotion = post.promotion ?? null;
  const oferta = promotion ? discountBadge(promotion) : null;
  // El día se calcula en hora de la ciudad, no en la del servidor.
  const acabaHoy = endsToday(post, cityDayRange().end);
  const slugNegocio = business?.slug ?? slug;
  const ruta = slugNegocio ? `/negocios/${slugNegocio}#p-${post.id}` : null;
  const enFeed = Boolean(business);

  return (
    <article
      id={`p-${post.id}`}
      className={cn(
        "tarjeta-marca group relative flex scroll-mt-24 flex-col overflow-hidden rounded-3xl border border-border bg-card",
        className,
      )}
    >
      {post.image_url ? (
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          <Image
            src={post.image_url}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 420px"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
          />
          <span className="absolute top-3 left-3 rounded-full bg-background/90 px-2.5 py-1 text-xs font-semibold backdrop-blur">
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
          <Badge variant="secondary">{POST_TYPE_LABEL[post.type]}</Badge>
          {oferta && <span className="etiqueta">{oferta}</span>}
        </div>
      )}

      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        {business && (
          <Link
            href={`/negocios/${business.slug}`}
            className="relative z-10 flex w-fit max-w-full items-center gap-2 text-sm font-semibold hover:text-marca-brasa"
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

        <h3 className="text-lg leading-snug font-extrabold text-balance sm:text-xl">
          {enFeed && ruta ? (
            <Link href={ruta} className="enlace-tarjeta outline-none">
              {post.title}
            </Link>
          ) : (
            post.title
          )}
        </h3>

        {post.body && (
          <p
            className={cn(
              "text-sm whitespace-pre-line text-muted-foreground",
              enFeed && "line-clamp-3",
            )}
          >
            {post.body}
          </p>
        )}

        {post.product && (
          <div className="flex items-center gap-3 rounded-2xl bg-secondary/60 p-2.5">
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
          <Vigencia post={post} acabaHoy={acabaHoy} />

          {ruta && (
            <ShareButton
              path={ruta}
              titulo={post.title}
              texto={
                business
                  ? `${post.title} — ${business.name}, en ¿Qué hay hoy?`
                  : `${post.title}, en ¿Qué hay hoy?`
              }
              soloIcono
              variant="ghost"
              size="icon-sm"
              etiqueta="Compartir publicación"
              className="relative z-10 -mr-1.5 shrink-0"
            />
          )}
        </div>
      </div>
    </article>
  );
}

function Vigencia({
  post,
  acabaHoy,
}: {
  post: PostWithProduct;
  acabaHoy: boolean;
}) {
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
