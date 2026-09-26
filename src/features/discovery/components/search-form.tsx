import { SearchIcon } from "lucide-react";
import { cn } from "cn";

/**
 * Buscador. Es un formulario GET normal apuntando a `/buscar`.
 *
 * Sin JavaScript: se envía, la URL queda con `?q=`, el resultado se puede
 * compartir y el botón de atrás funciona. Un buscador que escribe mientras
 * tecleas necesitaría estado en el cliente y una petición por pulsación, y
 * hoy no compra nada que esto no dé.
 *
 * El botón va dentro de la caja, como en cualquier buscador que la gente ya
 * conoce, y en la portada crece (`grande`) porque es la primera acción.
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
        "relative flex w-full items-center rounded-2xl border border-input bg-card shadow-sm transition-shadow focus-within:border-ring focus-within:ring-4 focus-within:ring-ring/30",
        grande && "shadow-xl shadow-marca-tinta/10",
        className,
      )}
    >
      <SearchIcon
        className={cn(
          "pointer-events-none absolute left-4 text-muted-foreground",
          grande ? "size-5" : "size-4",
        )}
        aria-hidden
      />
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        maxLength={120}
        placeholder="Pizza, café, ferretería…"
        aria-label="Buscar negocios y productos"
        className={cn(
          "w-full min-w-0 rounded-2xl bg-transparent pr-2 text-base outline-none placeholder:text-muted-foreground",
          grande ? "h-14 pl-12" : "h-12 pl-11",
        )}
      />
      <button
        type="submit"
        className={cn(
          "mr-1.5 shrink-0 rounded-xl bg-primary font-bold text-primary-foreground transition-colors hover:bg-primary/85 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          grande ? "h-11 px-5 text-base" : "h-9 px-4 text-sm",
        )}
      >
        Buscar
      </button>
    </form>
  );
}
