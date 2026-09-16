"use client";

import { Logo } from "@/components/brand/logo";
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
 */
export default function Error({ reset }: { reset: () => void }) {
  return (
    <div className="marca-sol marca-grano flex flex-1 flex-col items-center justify-center gap-6 overflow-hidden px-6 py-24 text-center">
      <Logo size="lg" />

      <div className="flex flex-col items-center gap-3">
        <h1 className="text-3xl font-black text-balance sm:text-4xl">
          Algo no ha salido bien
        </h1>
        <p className="max-w-sm text-pretty text-muted-foreground">
          Ha ocurrido un error inesperado por nuestra parte. Puedes intentarlo
          otra vez.
        </p>
      </div>

      <Button onClick={reset}>Reintentar</Button>
    </div>
  );
}
