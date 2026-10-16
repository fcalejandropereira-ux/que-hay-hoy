import Link from "next/link";

import { SearchIcon } from "lucide-react";

import { Chispas, Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

/**
 * El 404.
 *
 * Esta pantalla vive fuera de los grupos de rutas, así que no lleva cabecera
 * ni pie: sin el logo, sería la única página del sitio sin marca, y justo la
 * que más necesita decir dónde está uno.
 *
 * Es una hoja del almanaque (ADR 0037) que no está en el taco: el día que no
 * existe, el 404. En un sitio que habla de hoy, lo más probable es que lo
 * que se buscaba ya se haya acabado, y eso se dice.
 */
export default function NotFound() {
  return (
    <div className="marca-sol marca-grano flex flex-1 flex-col items-center justify-center gap-8 overflow-hidden px-6 py-16 text-center">
      <Link
        href="/"
        aria-label="Ir al inicio de ¿Qué hay hoy?"
        className="pulsable"
      >
        <Logo size="sm" decorative priority className="h-12 w-auto" />
      </Link>

      <div
        aria-hidden
        className="w-60 rotate-3 overflow-hidden rounded-[1.5rem] text-marca-tinta shadow-flotante"
      >
        <div className="flex items-baseline justify-between bg-marca-ambar px-5 py-3">
          <span className="font-display text-lg font-black">Ningún mes</span>
          <Chispas className="size-5" />
        </div>
        <div className="h-2 bg-marca-tinta" />
        <div className="bg-marca-papel px-5 pt-3 pb-5">
          <p className="font-display text-[5.5rem] leading-[0.85] font-black tracking-[-0.06em]">
            404
          </p>
          <p className="mt-2 font-display text-xl font-black">Ningún día</p>
        </div>
      </div>

      <div className="flex flex-col items-center gap-3">
        <h1 className="text-[2.2rem] leading-none font-black sm:text-5xl">
          Esta hoja no está en el taco
        </h1>
        <p className="max-w-md text-lg text-pretty text-muted-foreground">
          Puede que el enlace haya cambiado, o que lo que buscabas ya se haya
          acabado. Las dos cosas pasan a menudo en un sitio que habla de hoy.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2.5">
        <Button asChild size="lg">
          <Link href="/hoy">Ver lo de hoy</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/">Ir a Inicio</Link>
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
