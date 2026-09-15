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
      className="flex items-center gap-4 rounded-xl border border-border/60 p-4 transition-colors hover:bg-muted/40"
    >
      <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
        {business.logo_url ? (
          <Image
            src={business.logo_url}
            alt=""
            fill
            sizes="56px"
            className="object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <StoreIcon className="size-5" aria-hidden />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate font-medium">{business.name}</span>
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
