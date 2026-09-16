import Link from "next/link";

import { Chispas, Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

/**
 * El 404.
 *
 * Esta pantalla vive fuera de los grupos de rutas, así que no lleva cabecera
 * ni pie: sin el logo, sería la única página del sitio sin marca, y justo la
 * que más necesita decir dónde está uno.
 */
export default function NotFound() {
  return (
    <div className="marca-sol marca-grano flex flex-1 flex-col items-center justify-center gap-6 overflow-hidden px-6 py-24 text-center">
      <Link href="/">
        <Logo size="lg" />
      </Link>

      <div className="flex flex-col items-center gap-3">
        <Chispas className="size-7" />
        <h1 className="text-3xl font-black text-balance sm:text-4xl">
          Aquí no hay nada
        </h1>
        <p className="max-w-sm text-pretty text-muted-foreground">
          Puede que el enlace haya cambiado, o que lo que buscabas ya se haya
          acabado. Las dos cosas pasan a menudo en un sitio que habla de hoy.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild>
          <Link href="/">Volver al inicio</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/hoy">Ver lo de hoy</Link>
        </Button>
      </div>
    </div>
  );
}
