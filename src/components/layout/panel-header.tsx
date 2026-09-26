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
      <Link
        href={volverHref}
        className="-ml-3 inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4 shrink-0" aria-hidden />
        <span className="truncate">{volverTexto}</span>
      </Link>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-black tracking-tight text-balance sm:text-4xl">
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
