"use client";

import { Button } from "@/components/ui/button";

/**
 * Pantalla de error de la aplicación.
 *
 * No muestra el mensaje técnico: puede contener detalles de la base de datos.
 * El error real llega a los registros del servidor.
 */
export default function Error({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start justify-center gap-4 px-6 py-24">
      <h1 className="text-3xl font-semibold tracking-tight">
        Algo no ha salido bien
      </h1>
      <p className="text-muted-foreground">
        Ha ocurrido un error inesperado. Puedes intentarlo otra vez.
      </p>
      <Button onClick={reset}>Reintentar</Button>
    </div>
  );
}
