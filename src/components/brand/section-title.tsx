import { cn } from "cn";

/**
 * Encabezado de sección: el título, una entradilla corta si hace falta y, a
 * la derecha, una acción («Ver todo»).
 *
 * Es el mismo en todas las pantallas, y ese es su trabajo: que dos
 * secciones de dos páginas distintas se reconozcan como de la misma casa.
 *
 * `as` existe porque el nivel del encabezado depende de la página, no del
 * dibujo: en una sección de la portada es un `h2`, y en una pantalla que abre
 * con él es el `h1`. Un `h1` lleva además `data-titulo`: es el titular que,
 * al bajar, se pliega en la cabecera del móvil (`CabeceraViva`).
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
  lead?: React.ReactNode;
  as?: "h1" | "h2" | "h3";
  /** Un icono o un punto en vivo delante del título. */
  icono?: React.ReactNode;
  /** Un enlace o botón alineado a la derecha. */
  accion?: React.ReactNode;
  className?: string;
}) {
  const grande = Tag === "h1";

  return (
    <div className={cn("flex items-start justify-between gap-3", className)}>
      <div className="min-w-0 flex-1">
        <Tag
          data-titulo={grande ? titulo : undefined}
          className={cn(
            "flex items-center gap-2.5 leading-[0.95] font-black tracking-[-0.03em] text-balance",
            grande
              ? "text-[2.6rem] sm:text-[3.6rem]"
              : "text-[1.6rem] sm:text-[2.1rem]",
          )}
        >
          {icono}
          {titulo}
        </Tag>

        {lead && (
          <p
            className={cn(
              "text-pretty text-muted-foreground",
              grande ? "mt-3 text-lg" : "mt-1.5 text-[0.95rem]",
            )}
          >
            {lead}
          </p>
        )}
      </div>

      {accion && (
        <div className={cn("shrink-0", grande ? "mt-2" : "mt-0.5")}>
          {accion}
        </div>
      )}
    </div>
  );
}
