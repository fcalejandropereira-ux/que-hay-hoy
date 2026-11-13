import Image from "next/image";
import Link from "next/link";

import { BadgeCheckIcon } from "lucide-react";
import { cn } from "cn";

import { Chispas } from "@/components/brand/logo";
import { discountBadge } from "@/features/promotions/utils";

import { horaDe, ocurrenciaDeHoy, type Ocurrencia } from "../agenda";
import type { FeedPost } from "../types";
import { POST_TYPE_LABEL } from "../utils";
import { Momento } from "./momento";

/**
 * La tarjeta de lo que pasa hoy, en vertical y a toda foto: la de los
 * carruseles de la portada y de «Solo hoy».
 *
 * La foto es el anuncio, así que ocupa la tarjeta entera y el texto va
 * encima, sobre un velo de tinta que asegura que se lea sea cual sea la
 * foto. Arriba, el aviso en vivo («Empieza en 34 min»); abajo, quién, qué y
 * a qué hora. Si el negocio no subió foto, la tarjeta es un cartel de su
 * color —ámbar para una oferta, tinta para un evento, papel para lo demás—
 * y no un hueco gris.
 *
 * Toda la tarjeta lleva a la publicación, que entra desde la derecha.
 */
export function TarjetaMomento({
  post,
  ahora,
  className,
  prioridad = false,
}: {
  post: FeedPost & { ocurrencia?: Ocurrencia };
  ahora: Date;
  className?: string;
  /** La primera de la portada se pide antes que las demás. */
  prioridad?: boolean;
}) {
  const business = post.business;
  if (!business) return null;

  const ocurrencia = post.ocurrencia ?? ocurrenciaDeHoy(post, ahora);
  const oferta = post.promotion ? discountBadge(post.promotion) : null;
  const conFoto = Boolean(post.image_url);
  const cartel = !conFoto
    ? post.type === "promotion"
      ? "ambar"
      : post.type === "event"
        ? "tinta"
        : "papel"
    : null;
  const claro = cartel === "ambar" || cartel === "papel";

  return (
    <article
      className={cn(
        "tarjeta-marca pulsable group relative isolate flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-[1.6rem] shadow-tarjeta",
        cartel === "ambar" && "bg-marca-ambar text-marca-tinta",
        cartel === "papel" &&
          "bg-marca-papel text-marca-tinta ring-1 ring-border ring-inset",
        (conFoto || cartel === "tinta") && "bg-marca-tinta text-marca-papel",
        className,
      )}
    >
      {post.image_url ? (
        <>
          <Image
            src={post.image_url}
            alt={post.title}
            fill
            priority={prioridad}
            sizes="(max-width: 768px) 72vw, 320px"
            className="-z-10 object-cover transition-transform duration-700 ease-salida group-hover:scale-[1.04]"
          />
          {/* El velo: más denso abajo, donde va el texto. */}
          <span
            aria-hidden
            className="absolute inset-0 -z-10 bg-gradient-to-t from-marca-tinta/95 via-marca-tinta/35 via-55% to-marca-tinta/10"
          />
        </>
      ) : (
        <Chispas
          className={cn(
            "absolute -top-6 -right-8 -z-10 size-44 rotate-12",
            cartel === "tinta" ? "opacity-60" : "opacity-90",
          )}
        />
      )}

      {/* `flex-wrap`: «Empieza en 34 min» y «2x1 o regalo» no caben en una
          línea en una tarjeta estrecha, y la etiqueta se montaba encima del
          aviso. Si no caben, la etiqueta baja a su propia línea, a la
          derecha. */}
      <div className="flex flex-wrap items-start justify-between gap-2 p-3">
        {ocurrencia ? (
          <Momento
            ocurrencia={ocurrencia}
            ahora={ahora.toISOString()}
            compacto
          />
        ) : (
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-extrabold",
              claro
                ? "bg-marca-tinta/10"
                : "bg-marca-papel/90 text-marca-tinta",
            )}
          >
            {POST_TYPE_LABEL[post.type]}
          </span>
        )}
        {oferta && <span className="etiqueta ml-auto shrink-0">{oferta}</span>}
      </div>

      <div className="p-4 pt-10">
        <p
          className={cn(
            "flex min-w-0 items-center gap-1.5 text-[0.8rem] font-bold",
            claro ? "text-marca-tinta/75" : "text-marca-papel/85",
          )}
        >
          <span className="truncate">{business.name}</span>
          {business.is_verified && (
            <BadgeCheckIcon
              aria-label="Verificado"
              className="size-3.5 shrink-0 text-marca-ambar"
            />
          )}
        </p>
        <h3 className="mt-1 line-clamp-3 font-display text-[1.4rem] leading-[1.05] font-black tracking-tight">
          <Link
            href={`/negocios/${business.slug}/${post.id}`}
            transitionTypes={["avanza"]}
            className="enlace-tarjeta outline-none"
          >
            {post.title}
          </Link>
        </h3>
        {ocurrencia && !ocurrencia.todoElDia && (
          <p
            className={cn(
              "mt-2 text-[0.8rem] font-semibold tabular-nums",
              claro ? "text-marca-tinta/70" : "text-marca-papel/75",
            )}
          >
            {horaDe(ocurrencia.inicio)} – {horaDe(ocurrencia.fin)}
          </p>
        )}
      </div>
    </article>
  );
}
