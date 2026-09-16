import { SearchIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

/**
 * Buscador. Es un formulario GET normal apuntando a `/buscar`.
 *
 * Sin JavaScript: se envía, la URL queda con `?q=`, el resultado se puede
 * compartir y el botón de atrás funciona. Un buscador que escribe mientras
 * tecleas necesitaría estado en el cliente y una petición por pulsación, y
 * hoy no compra nada que esto no dé.
 */
export function SearchForm({
  defaultValue,
  autoFocus,
}: {
  defaultValue?: string;
  autoFocus?: boolean;
}) {
  return (
    <form
      action="/buscar"
      method="get"
      role="search"
      className="flex w-full items-center gap-2"
    >
      <div className="relative flex-1">
        <SearchIcon
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          type="search"
          name="q"
          defaultValue={defaultValue}
          autoFocus={autoFocus}
          maxLength={120}
          placeholder={`Busca en ${siteConfig.city.name}: pizza, ferretería, café...`}
          aria-label="Buscar negocios y productos"
          className="h-12 w-full rounded-xl border border-input bg-card pr-3 pl-10 text-base shadow-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>

      <Button type="submit" size="lg" className="h-12 px-5 font-bold">
        Buscar
      </Button>
    </form>
  );
}
