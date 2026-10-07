"use client";

import { useEffect } from "react";

import Link from "next/link";

import { Chispas, Logo } from "@/components/brand/logo";
import { enviarError } from "@/components/errores/reportar-errores";
import { Button } from "@/components/ui/button";

/**
 * Pantalla de error de la aplicación.
 *
 * No muestra el mensaje técnico: puede contener detalles de la base de datos.
 * El error real llega a los registros del servidor.
 *
 * Lleva el logo por lo mismo que el 404: es de las pocas pantallas que se ven
 * sin cabecera, y una pantalla de error sin marca parece una página rota de
 * otro sitio.
 *
 * «Reintentar» usa `retry`, no `reset`: `reset` solo vuelve a pintar lo que
 * ya había en el navegador, y como casi todos los fallos vienen del servidor,
 * el botón no hacía nada. `retry` vuelve a pedirle la página al servidor.
 *
 * Un error con `digest` viene del servidor y ya se apuntó allí
 * (`instrumentation.ts`); uno sin él nació en el navegador y se manda desde
 * aquí (ADR 0036).
 */
export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    if (!error.digest) enviarError(`${error.name}: ${error.message}`);
  }, [error]);

  return (
    <div className="marca-sol marca-grano flex flex-1 flex-col items-center justify-center gap-7 overflow-hidden px-6 py-24 text-center">
      <div className="relative">
        <Logo size="lg" className="h-32 w-auto rotate-6 grayscale-[35%]" />
        <Chispas className="absolute -top-3 -left-6 size-9 -scale-x-100" />
      </div>

      <div className="flex flex-col items-center gap-3">
        <h1 className="text-3xl font-black text-balance sm:text-5xl">
          Algo no ha salido bien
        </h1>
        <p className="max-w-md text-lg text-pretty text-muted-foreground">
          Ha ocurrido un error inesperado por nuestra parte. Puedes intentarlo
          otra vez; si sigue pasando, vuelve en un rato.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2.5">
        <Button size="lg" onClick={() => retry()}>
          Reintentar
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/">Volver al inicio</Link>
        </Button>
      </div>
    </div>
  );
}
