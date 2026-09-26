import Link from "next/link";

import { SearchIcon } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

/**
 * El 404.
 *
 * Esta pantalla vive fuera de los grupos de rutas, así que no lleva cabecera
 * ni pie: sin el logo, sería la única página del sitio sin marca, y justo la
 * que más necesita decir dónde está uno. El logo hace de cero: es el único
 * sitio de la web donde se permite jugar con él.
 */
export default function NotFound() {
  return (
    <div className="marca-sol marca-grano flex flex-1 flex-col items-center justify-center gap-8 overflow-hidden px-6 py-20 text-center">
      <Link
        href="/"
        aria-label="Ir al inicio de ¿Qué hay hoy?"
        className="flex items-center gap-2 sm:gap-4"
      >
        <span
          aria-hidden
          className="font-display text-[7rem] leading-none font-black sm:text-[11rem]"
        >
          4
        </span>
        <Logo
          size="xl"
          decorative
          priority
          className="h-28 w-auto -rotate-6 drop-shadow-lg sm:h-44"
        />
        <span
          aria-hidden
          className="font-display text-[7rem] leading-none font-black sm:text-[11rem]"
        >
          4
        </span>
      </Link>

      <div className="flex flex-col items-center gap-3">
        <h1 className="text-3xl font-black text-balance sm:text-5xl">
          Aquí no hay nada
        </h1>
        <p className="max-w-md text-lg text-pretty text-muted-foreground">
          Puede que el enlace haya cambiado, o que lo que buscabas ya se haya
          acabado. Las dos cosas pasan a menudo en un sitio que habla de hoy.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2.5">
        <Button asChild size="lg">
          <Link href="/">Volver al inicio</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/hoy">Ver lo de hoy</Link>
        </Button>
        <Button asChild size="lg" variant="ghost">
          <Link href="/buscar">
            <SearchIcon aria-hidden />
            Buscar
          </Link>
        </Button>
      </div>
    </div>
  );
}
