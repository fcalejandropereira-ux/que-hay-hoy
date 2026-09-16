import Image from "next/image";
import Link from "next/link";

import { StoreIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatDistance } from "@/lib/geo";

import type { BusinessWithCategory } from "../types";
import { VerifiedBadge } from "./business-status-badge";

/**
 * Tarjeta de negocio para listados.
 *
 * `distanceM` solo llega desde el listado por cercanía. El resto de pantallas
 * no lo pasan y la tarjeta es la misma.
 */
export function BusinessCard({
  business,
  distanceM,
}: {
  business: BusinessWithCategory;
  distanceM?: number | null;
}) {
  return (
    <Link
      href={`/negocios/${business.slug}`}
      // `min-w-0` no es decorativo: sin él, la tarjeta es un elemento de
      // rejilla con `min-width: auto` y la rejilla la ensancha hasta que quepa
      // la dirección entera sin cortar. En un móvil de 360 px eso empujaba el
      // documento a 435 y **toda** la página se desplazaba de lado.
      className="tarjeta-marca flex min-w-0 items-center gap-4 rounded-xl border border-border bg-card p-4"
    >
      <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-accent">
        {business.logo_url ? (
          <Image
            src={business.logo_url}
            alt=""
            fill
            sizes="56px"
            className="object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-marca-brasa">
            <StoreIcon className="size-5" aria-hidden />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate font-bold">{business.name}</span>
          {business.is_verified && <VerifiedBadge />}
        </div>

        <p className="mt-0.5 truncate text-sm text-muted-foreground">
          {business.address}
        </p>

        {typeof distanceM === "number" && (
          <p className="mt-0.5 text-sm text-muted-foreground">
            {formatDistance(distanceM)}
          </p>
        )}
      </div>

      {business.category && (
        <Badge variant="outline" className="hidden sm:inline-flex">
          {business.category.name}
        </Badge>
      )}
    </Link>
  );
}
