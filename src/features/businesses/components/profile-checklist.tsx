import Link from "next/link";

import { CheckIcon, ChevronRightIcon, PartyPopperIcon } from "lucide-react";
import { cn } from "cn";

import type { PasoPerfil } from "../perfil-completo";

/**
 * La lista de «Completa tu perfil» del panel.
 *
 * Primero lo que falta, después lo hecho: lo que hay que hacer no debe
 * quedar escondido al final. Cuando está todo, la lista se recoge en una
 * línea de enhorabuena y deja de ocupar sitio.
 */
export function ProfileChecklist({ pasos }: { pasos: PasoPerfil[] }) {
  const hechos = pasos.filter((paso) => paso.hecho).length;
  const total = pasos.length;
  const porcentaje = Math.round((hechos / total) * 100);

  if (hechos === total) {
    return (
      <div className="flex items-center gap-4 rounded-[1.6rem] bg-card p-5 text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset">
        <span className="marca-mancha flex size-12 shrink-0 items-center justify-center">
          <PartyPopperIcon className="size-5 text-marca-tinta" aria-hidden />
        </span>
        <div>
          <p className="font-display text-lg font-extrabold">
            Tu perfil está completo
          </p>
          <p className="text-sm text-muted-foreground">
            Ahora, lo que más se nota es publicar a menudo.
          </p>
        </div>
      </div>
    );
  }

  const ordenados = [
    ...pasos.filter((paso) => !paso.hecho),
    ...pasos.filter((paso) => paso.hecho),
  ];

  return (
    <section className="rounded-[1.6rem] bg-card p-5 text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-black">Completa tu perfil</h2>
          <p className="text-sm text-muted-foreground">
            Lo que falta para que la gente te encuentre y te elija.
          </p>
        </div>
        <p className="font-display text-2xl font-black tabular-nums">
          {hechos}
          <span className="text-base text-muted-foreground">/{total}</span>
        </p>
      </div>

      <div
        className="mt-4 h-2.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Perfil completado"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={porcentaje}
      >
        <div
          className="h-full rounded-full bg-primary transition-[width]"
          style={{ width: `${porcentaje}%` }}
        />
      </div>

      <ul className="mt-4 grid gap-1">
        {ordenados.map((paso) => (
          <li key={paso.clave}>
            <Link
              href={paso.href}
              className={cn(
                "group flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-muted",
                paso.hecho && "opacity-60",
              )}
            >
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full border-2",
                  paso.hecho
                    ? "border-abierto bg-abierto text-background"
                    : "border-border",
                )}
              >
                {paso.hecho && <CheckIcon className="size-4" aria-hidden />}
                <span className="sr-only">
                  {paso.hecho ? "Hecho:" : "Pendiente:"}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "block text-sm font-semibold",
                    paso.hecho && "line-through decoration-muted-foreground/60",
                  )}
                >
                  {paso.titulo}
                </span>
                {!paso.hecho && (
                  <span className="block text-sm text-muted-foreground">
                    {paso.porque}
                  </span>
                )}
              </span>
              {!paso.hecho && (
                <ChevronRightIcon
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
