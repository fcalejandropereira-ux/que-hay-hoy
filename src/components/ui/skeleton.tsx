import { cn } from "cn";

/**
 * Un hueco gris con el tamaño de lo que va a llegar.
 *
 * Es decorativo: quien anuncia «Cargando» es el contenedor (`Cargando`, en
 * `components/loading`), una sola vez, y no cada bloque.
 */
export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      data-slot="skeleton"
      className={cn(
        "animate-pulse rounded-md bg-muted motion-reduce:animate-none",
        className,
      )}
      {...props}
    />
  );
}
