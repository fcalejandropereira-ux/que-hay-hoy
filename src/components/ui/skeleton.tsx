import { cn } from "cn";

/**
 * Un hueco con el tamaño de lo que va a llegar, con un brillo cálido que
 * pasa (`.hueco`, en `globals.css`).
 *
 * Es decorativo: quien anuncia «Cargando» es el contenedor (`Cargando`, en
 * `components/loading`), una sola vez, y no cada bloque.
 */
export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      data-slot="skeleton"
      className={cn("hueco rounded-lg", className)}
      {...props}
    />
  );
}
