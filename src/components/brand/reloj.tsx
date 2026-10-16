"use client";

import { useEffect, useState } from "react";

import { formatTime } from "@/lib/datetime";

/**
 * La hora de San Miguel, al día mientras la página esté abierta.
 *
 * Empieza por la hora con la que pintó el servidor y no por `Date.now()`:
 * así el HTML del servidor y el del navegador coinciden, y React no avisa de
 * una discrepancia cuando el minuto cambia entre los dos.
 */
export function Reloj({
  inicial,
  className,
}: {
  /** El instante con el que pintó el servidor, en ISO. */
  inicial: string;
  className?: string;
}) {
  const [instante, setInstante] = useState(inicial);

  useEffect(() => {
    const id = window.setInterval(
      () => setInstante(new Date().toISOString()),
      15_000,
    );
    return () => window.clearInterval(id);
  }, []);

  return (
    <time dateTime={instante} className={className}>
      {formatTime(instante)}
    </time>
  );
}
