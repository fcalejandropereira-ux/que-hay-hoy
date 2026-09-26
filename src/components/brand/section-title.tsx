import { cn } from "cn";

/**
 * Encabezado de sección: el título con una barra ámbar delante y, si hace
 * falta, una acción a la derecha («Ver todo»).
 *
 * Es el mismo gesto en todas las pantallas, y ese es su trabajo: que dos
 * secciones de dos páginas distintas se reconozcan como de la misma casa sin
 * tener que repetir el logo.
 *
 * `as` existe porque el nivel del encabezado depende de la página, no del
 * dibujo: en una sección de la portada es un `h2`, y en una pantalla que abre
 * con él es el `h1`. Confundir jerarquía con estilo rompe la navegación por
 * encabezados de un lector de pantalla.
 */
export function SectionTitle({
  titulo,
  lead,
  as: Tag = "h2",
  icono,
  accion,
  className,
}: {
  titulo: string;
  lead?: string;
  as?: "h1" | "h2" | "h3";
  /** Un icono delante del título, en lugar de la barra. */
  icono?: React.ReactNode;
  /** Un enlace o botón alineado a la derecha. */
  accion?: React.ReactNode;
  className?: string;
}) {
  const grande = Tag === "h1";

  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-3",
        className,
      )}
    >
      <div className="min-w-0">
        <Tag
          className={cn(
            "flex items-center gap-2.5 font-black tracking-tight text-balance",
            grande ? "text-3xl sm:text-5xl" : "text-2xl sm:text-3xl",
          )}
        >
          {icono ?? (
            <span
              aria-hidden
              className={cn(
                "shrink-0 rounded-full bg-marca-ambar",
                grande ? "h-9 w-2 sm:h-12" : "h-6 w-1.5 sm:h-7",
              )}
            />
          )}
          {titulo}
        </Tag>

        {lead && (
          <p
            className={cn(
              "text-pretty text-muted-foreground",
              grande ? "mt-3 text-lg" : "mt-1.5",
            )}
          >
            {lead}
          </p>
        )}
      </div>

      {accion && <div className="shrink-0">{accion}</div>}
    </div>
  );
}
