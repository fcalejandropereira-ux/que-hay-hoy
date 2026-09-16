import Image from "next/image";
import Link from "next/link";

import { StoreIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { VerifiedBadge } from "@/features/businesses/components/business-status-badge";
import type { BusinessRef } from "@/features/businesses/types";
import { formatPrice } from "@/features/products/utils";
import { PromotionDetails } from "@/features/promotions/components/promotion-details";
import type { Promotion } from "@/features/promotions/types";
import { discountBadge } from "@/features/promotions/utils";
import { cityDayRange, formatDateTime, formatTime } from "@/lib/datetime";

import type { PostWithProduct } from "../types";
import { POST_TYPE_LABEL, endsToday } from "../utils";

/**
 * Publicación.
 *
 * En el perfil de un negocio se muestra sin cabecera, porque ya se sabe de
 * quién es. En un feed se le pasa `business` y la tarjeta se firma sola.
 */
export function PostCard({
  post,
  business,
}: {
  post: PostWithProduct & { promotion?: Promotion | null };
  business?: BusinessRef | null;
}) {
  const promotion = post.promotion ?? null;
  const oferta = promotion ? discountBadge(promotion) : null;
  // El día se calcula en hora de la ciudad, no en la del servidor.
  const acabaHoy = endsToday(post, cityDayRange().end);

  return (
    <article className="tarjeta-marca overflow-hidden rounded-xl border border-border bg-card">
      {business && (
        <Link
          href={`/negocios/${business.slug}`}
          className="flex items-center gap-2 border-b border-border bg-secondary/40 p-3 transition-colors hover:bg-accent"
        >
          <div className="relative size-8 shrink-0 overflow-hidden rounded-full bg-accent">
            {business.logo_url ? (
              <Image
                src={business.logo_url}
                alt=""
                fill
                sizes="32px"
                className="object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-marca-brasa">
                <StoreIcon className="size-4" aria-hidden />
              </div>
            )}
          </div>

          <span className="truncate text-sm font-medium">{business.name}</span>
          {business.is_verified && <VerifiedBadge />}
        </Link>
      )}

      {post.image_url && (
        <div className="relative aspect-[16/9] bg-muted">
          <Image
            src={post.image_url}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 640px"
            className="object-cover"
          />
        </div>
      )}

      <div className="grid gap-2 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{POST_TYPE_LABEL[post.type]}</Badge>

          {oferta && <Badge variant="marca">{oferta}</Badge>}

          {acabaHoy && (
            <Badge variant="hoy">
              Termina hoy a las {formatTime(post.ends_at!)}
            </Badge>
          )}

          <span className="text-xs text-muted-foreground">
            {formatDateTime(post.starts_at)}
          </span>
        </div>

        <h3 className="text-lg leading-snug font-extrabold text-balance">
          {post.title}
        </h3>

        {post.body && (
          <p className="text-sm whitespace-pre-line text-muted-foreground">
            {post.body}
          </p>
        )}

        {post.product && (
          <div className="mt-1 flex items-center gap-3 rounded-lg border border-border bg-secondary/50 p-2">
            {post.product.image_url && (
              <div className="relative size-12 shrink-0 overflow-hidden rounded bg-muted">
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
              <p className="truncate text-sm font-medium">
                {post.product.name}
              </p>
              {formatPrice(post.product.price) && (
                <p className="text-sm text-muted-foreground">
                  {formatPrice(post.product.price)}
                </p>
              )}
            </div>
          </div>
        )}

        {promotion && <PromotionDetails promotion={promotion} />}

        {post.ends_at && !acabaHoy && (
          <p className="text-xs text-muted-foreground">
            Disponible hasta el {formatDateTime(post.ends_at)}
          </p>
        )}
      </div>
    </article>
  );
}
