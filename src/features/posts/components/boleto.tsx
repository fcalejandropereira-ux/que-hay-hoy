import Image from "next/image";
import Link from "next/link";

import { cn } from "cn";

import { discountBadge } from "@/features/promotions/utils";

import { horaDe, type Ocurrencia } from "../agenda";
import type { FeedPost } from "../types";
import { Momento } from "./momento";

/**
 * Una línea de la agenda del día, recortada como un boleto: la hora en el
 * talón, el qué y el quién en el cuerpo, y el aviso en vivo debajo.
 *
 * Es la forma de leer «Solo hoy» de un vistazo: la columna de horas a la
 * izquierda se lee de arriba abajo como un horario, y cada boleto lleva a su
 * publicación. Las muescas son una máscara (`.boleto`, en `globals.css`), así
 * que el corte se ve igual sobre papel que de noche.
 */
export function Boleto({
  post,
  ocurrencia,
  ahora,
  manana = false,
  className,
}: {
  post: FeedPost;
  ocurrencia: Ocurrencia;
  ahora: Date;
  /** Lo que ya está anunciado para mañana: sin aviso en vivo todavía. */
  manana?: boolean;
  className?: string;
}) {
  const business = post.business;
  if (!business) return null;

  const oferta = post.promotion ? discountBadge(post.promotion) : null;
  const [hora, sufijo] = ocurrencia.todoElDia
    ? ["Todo", "el día"]
    : partir(horaDe(ocurrencia.inicio));

  return (
    <article
      className={cn(
        "boleto tarjeta-marca pulsable relative grid grid-cols-[5.75rem_2px_minmax(0,1fr)] rounded-[1.35rem] bg-card text-card-foreground",
        className,
      )}
    >
      <div className="boleto-talon flex flex-col items-center justify-center px-2 py-4 text-center transition-colors duration-500">
        <span
          className={cn(
            "font-display leading-none font-black tracking-tight tabular-nums",
            ocurrencia.todoElDia ? "text-[1.15rem]" : "text-[1.55rem]",
          )}
        >
          {hora}
        </span>
        <span className="mt-1 text-[0.7rem] font-extrabold tracking-wide text-muted-foreground uppercase">
          {sufijo}
        </span>
      </div>

      <span aria-hidden className="boleto-corte my-3 text-foreground" />

      <div className="flex min-w-0 items-center gap-3 py-3 pr-3 pl-4">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.8rem] font-bold text-muted-foreground">
            {business.name}
          </p>
          <h3 className="mt-0.5 line-clamp-2 text-[1.05rem] leading-tight font-extrabold">
            <Link
              href={`/negocios/${business.slug}/${post.id}`}
              transitionTypes={["avanza"]}
              className="enlace-tarjeta outline-none"
            >
              {post.title}
            </Link>
          </h3>
          {manana ? (
            <p className="mt-2 text-xs font-bold text-muted-foreground">
              Mañana
              {!ocurrencia.todoElDia && ` · hasta ${horaDe(ocurrencia.fin)}`}
            </p>
          ) : (
            <Momento
              ocurrencia={ocurrencia}
              ahora={ahora.toISOString()}
              compacto
              className="mt-2"
            />
          )}
        </div>

        {(post.image_url || oferta) && (
          <div className="relative size-[4.25rem] shrink-0">
            {post.image_url && (
              <span className="absolute inset-0 overflow-hidden rounded-2xl bg-muted">
                <Image
                  src={post.image_url}
                  alt=""
                  fill
                  sizes="68px"
                  className="object-cover"
                />
              </span>
            )}
            {oferta && (
              <span
                className={cn(
                  "etiqueta absolute text-[0.75rem]",
                  post.image_url
                    ? "-right-1.5 -bottom-2"
                    : "inset-x-0 top-1/2 -translate-y-1/2 justify-center",
                )}
              >
                {oferta}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function partir(texto: string): [string, string] {
  const espacio = texto.indexOf(" ");
  return [texto.slice(0, espacio), texto.slice(espacio + 1)];
}
