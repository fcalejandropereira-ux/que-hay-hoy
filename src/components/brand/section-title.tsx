import { cn } from "cn";

/**
 * Encabezado de sección: el título con una barra ámbar delante.
 *
 * Es el mismo gesto en todas las pantallas públicas, y ese es su trabajo: que
 * dos secciones de dos páginas distintas se reconozcan como de la misma casa
 * sin tener que repetir el logo.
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
  className,
}: {
  titulo: string;
  lead?: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  const grande = Tag === "h1";

  return (
    <div className={className}>
      <Tag
        className={cn(
          "flex items-center gap-2.5 font-extrabold tracking-tight",
          grande ? "text-3xl sm:text-4xl" : "text-xl",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "shrink-0 rounded-full bg-marca-ambar",
            grande ? "h-8 w-1.5 sm:h-10" : "h-5 w-1",
          )}
        />
        {titulo}
      </Tag>

      {lead && (
        <p
          className={cn(
            "text-pretty text-muted-foreground",
            grande ? "mt-3 text-base" : "mt-1.5 text-sm",
          )}
        >
          {lead}
        </p>
      )}
    </div>
  );
}
