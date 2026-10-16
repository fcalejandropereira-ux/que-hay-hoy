import { ArrowRightIcon, SearchIcon } from "lucide-react";
import { cn } from "cn";

/**
 * Buscador. Es un formulario GET normal apuntando a `/buscar`.
 *
 * Sin JavaScript: se envía, la URL queda con `?q=`, el resultado se puede
 * compartir y el botón de atrás funciona. Un buscador que escribe mientras
 * tecleas necesitaría estado en el cliente y una petición por pulsación, y
 * hoy no compra nada que esto no dé.
 *
 * Es una pastilla, como la barra de búsqueda de cualquier aplicación, con el
 * botón redondo dentro; en la portada crece (`grande`) porque es la primera
 * acción. El teclado del móvil muestra «Buscar» (`enterKeyHint`).
 */
export function SearchForm({
  defaultValue,
  autoFocus,
  grande = false,
  className,
}: {
  defaultValue?: string;
  autoFocus?: boolean;
  grande?: boolean;
  className?: string;
}) {
  return (
    <form
      action="/buscar"
      method="get"
      role="search"
      className={cn(
        "relative flex w-full items-center rounded-full bg-card text-card-foreground shadow-tarjeta ring-1 ring-border transition-[box-shadow] duration-200 ring-inset focus-within:ring-2 focus-within:ring-foreground/80",
        className,
      )}
    >
      <SearchIcon
        className={cn(
          "pointer-events-none absolute text-muted-foreground",
          grande ? "left-5 size-5" : "left-4 size-[1.1rem]",
        )}
        strokeWidth={2.4}
        aria-hidden
      />
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        maxLength={120}
        enterKeyHint="search"
        autoComplete="off"
        placeholder="Pupusas, café, barbería…"
        aria-label="Buscar negocios y productos"
        className={cn(
          "w-full min-w-0 rounded-full bg-transparent pr-2 text-base font-semibold outline-none placeholder:font-normal placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden",
          grande ? "h-14 pl-[3.25rem]" : "h-12 pl-11",
        )}
      />
      <button
        type="submit"
        aria-label="Buscar"
        className={cn(
          "pulsable mr-1.5 flex shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/85 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          grande ? "size-11" : "size-9",
        )}
      >
        <ArrowRightIcon
          className={grande ? "size-5" : "size-4"}
          strokeWidth={2.6}
          aria-hidden
        />
      </button>
    </form>
  );
}
