import Image from "next/image";
import Link from "next/link";

import { ChevronRightIcon, StoreIcon } from "lucide-react";
import { cn } from "cn";

import { Chispas } from "@/components/brand/logo";
import { formatDistance } from "@/lib/geo";

import type { BusinessWithCategory } from "../types";
import { EstadoApertura } from "./apertura";
import { VerifiedBadge } from "./business-status-badge";

/**
 * Tarjeta de negocio para listados, en dos formas:
 *
 * · `tarjeta`, con la portada: para rejillas y rieles, donde hay pocas y cada
 *   una tiene que invitar a entrar.
 * · `fila`, compacta: para listas largas en un móvil, donde lo que importa es
 *   ver muchas de un vistazo y saber cuáles están abiertas.
 *
 * `distanceM` solo llega desde el listado por cercanía.
 *
 * `min-w-0` no es decorativo: sin él, la tarjeta es un elemento de rejilla con
 * `min-width: auto` y la rejilla la ensancha hasta que quepa la dirección
 * entera sin cortar. En un móvil de 360 px eso empujaba el documento a 435 y
 * toda la página se desplazaba de lado.
 */
export function BusinessCard({
  business,
  distanceM,
  variante = "fila",
  className,
}: {
  business: BusinessWithCategory;
  distanceM?: number | null;
  variante?: "fila" | "tarjeta";
  className?: string;
}) {
  const distancia =
    typeof distanceM === "number" ? formatDistance(distanceM) : null;

  if (variante === "tarjeta") {
    return (
      <Link
        href={`/negocios/${business.slug}`}
        transitionTypes={["avanza"]}
        className={cn(
          "tarjeta-marca pulsable group flex min-w-0 flex-col overflow-hidden rounded-[1.6rem] bg-card text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset",
          className,
        )}
      >
        <div className="relative m-1.5 mb-0 aspect-[16/10] overflow-hidden rounded-[1.25rem] bg-secondary">
          {business.cover_url ? (
            <Image
              src={business.cover_url}
              alt=""
              fill
              sizes="(max-width: 768px) 80vw, 400px"
              className="object-cover transition-transform duration-700 ease-salida group-hover:scale-[1.04] motion-reduce:transition-none"
            />
          ) : (
            <div className="marca-grano size-full bg-accent">
              <Chispas className="absolute top-4 right-5 size-9 opacity-80" />
            </div>
          )}
          {business.category && (
            <span className="absolute top-2.5 left-2.5 rounded-full bg-marca-papel/90 px-2.5 py-1 text-xs font-extrabold text-marca-tinta backdrop-blur">
              {business.category.name}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-1 px-4 pb-4">
          <Logo
            business={business}
            className="-mt-7 size-14 rounded-full shadow-tarjeta ring-[3px] ring-card"
          />
          <div className="mt-1.5 flex min-w-0 items-center gap-1.5">
            <span className="truncate font-display text-[1.15rem] leading-tight font-black">
              {business.name}
            </span>
            {business.is_verified && <VerifiedBadge compacto />}
          </div>
          <EstadoApertura tramos={business.hours} className="text-[0.85rem]" />
          <p className="truncate text-[0.85rem] text-muted-foreground">
            {distancia ? `${distancia} · ` : ""}
            {business.address}
          </p>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/negocios/${business.slug}`}
      transitionTypes={["avanza"]}
      className={cn(
        "pulsable group flex min-w-0 items-center gap-3.5 rounded-[1.35rem] bg-card p-2.5 pr-3 text-card-foreground shadow-tarjeta ring-1 ring-border/60 transition-colors ring-inset hover:ring-foreground/20",
        className,
      )}
    >
      <Logo business={business} className="size-[3.75rem] rounded-2xl" />

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate font-display text-[1.05rem] font-black">
            {business.name}
          </span>
          {business.is_verified && <VerifiedBadge compacto />}
        </div>

        <p className="truncate text-[0.85rem] text-muted-foreground">
          {[business.category?.name, distancia].filter(Boolean).join(" · ") ||
            business.address}
        </p>

        <EstadoApertura
          tramos={business.hours}
          className="mt-0.5 max-w-full text-[0.8rem]"
        />
      </div>

      <ChevronRightIcon
        className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}

function Logo({
  business,
  className,
}: {
  business: Pick<BusinessWithCategory, "logo_url">;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative block shrink-0 overflow-hidden rounded-2xl bg-accent",
        className,
      )}
    >
      {business.logo_url ? (
        <Image
          src={business.logo_url}
          alt=""
          fill
          sizes="64px"
          className="object-cover"
        />
      ) : (
        <span className="flex size-full items-center justify-center text-marca-brasa">
          <StoreIcon className="size-6" aria-hidden />
        </span>
      )}
    </span>
  );
}
