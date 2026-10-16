import Link from "next/link";

import { ArrowLeftIcon } from "lucide-react";

/**
 * La cabecera de las pantallas del panel: de dónde se viene, qué es esto y la
 * acción principal. La misma en todas, para que moverse por el panel no
 * obligue a buscar el botón de volver en un sitio distinto cada vez.
 */
export function PanelHeader({
  volverHref,
  volverTexto,
  titulo,
  descripcion,
  accion,
}: {
  volverHref: string;
  volverTexto: string;
  titulo: string;
  descripcion?: React.ReactNode;
  accion?: React.ReactNode;
}) {
  return (
    <div>
      {/* En el móvil, volver está en la cabecera del sitio. */}
      <Link
        href={volverHref}
        transitionTypes={["vuelve"]}
        className="-ml-3 hidden max-w-full items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:inline-flex"
      >
        <ArrowLeftIcon className="size-4 shrink-0" aria-hidden />
        <span className="truncate">{volverTexto}</span>
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4 md:mt-4">
        <div className="min-w-0">
          <h1
            data-titulo={titulo}
            className="text-[2.2rem] leading-[0.95] font-black tracking-[-0.03em] sm:text-5xl"
          >
            {titulo}
          </h1>
          {descripcion && (
            <p className="mt-1.5 text-pretty text-muted-foreground">
              {descripcion}
            </p>
          )}
        </div>
        {accion}
      </div>
    </div>
  );
}
