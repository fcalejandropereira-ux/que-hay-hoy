"use client";

import { useEffect, useState } from "react";

import { ClockIcon } from "lucide-react";

import { Chispas } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";

import {
  aLasHora,
  dentroDe,
  empiezaEn,
  hastaLaHora,
  momentoDe,
  type Ocurrencia,
} from "../agenda";

/**
 * En qué punto está hoy lo que anuncia una publicación, al día mientras la
 * página esté abierta: «Hoy a las 6:00 p. m.», y a las cinco, sin recargar,
 * «Empieza en 1 hora». Es el aviso que pidió el dueño (ADR 0030).
 *
 * - **Empieza pronto** (menos de una hora): brasa y la chispa latiendo, y la
 *   tarjeta entera se enciende (`data-momento`, ver `globals.css`).
 * - **Ahora mismo**: el verde de «abierto», hasta qué hora.
 * - **Hoy, todo el día**: la chispa roja de lo que termina hoy.
 * - **Más tarde**: la hora, y cuánto falta.
 *
 * Como `Countdown`, empieza por el instante con el que pintó el servidor y
 * no por `Date.now()`: así el HTML del servidor y el del navegador coinciden,
 * y React no avisa de una discrepancia cuando el minuto cambia entre los dos.
 */
export function Momento({
  ocurrencia,
  ahora,
  cada,
}: {
  ocurrencia: Ocurrencia;
  /** El instante con el que pintó el servidor. */
  ahora: string;
  /** «Cada martes», si se repite. */
  cada?: string | null;
}) {
  const [instante, setInstante] = useState(ahora);

  useEffect(() => {
    const actualizar = () => setInstante(new Date().toISOString());
    actualizar();
    const id = window.setInterval(actualizar, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const momento = momentoDe(ocurrencia, new Date(instante));

  if (momento.estado === "termino") {
    return (
      <p data-momento="termino" className="text-xs text-muted-foreground">
        Ya terminó
      </p>
    );
  }

  let distintivo: React.ReactNode;
  let detalle: string;

  switch (momento.estado) {
    case "pronto":
      distintivo = (
        <Badge variant="pronto" className="h-7 px-2.5">
          <Chispas className="marca-latido [&_path]:stroke-marca-tinta" />
          {empiezaEn(momento.faltan)}
        </Badge>
      );
      detalle = aLasHora(ocurrencia.inicio);
      break;
    case "ahora":
      distintivo = (
        <Badge variant="ahora" className="h-7 px-2.5">
          <span aria-hidden className="size-1.5 rounded-full bg-current" />
          Ahora mismo
        </Badge>
      );
      detalle = hastaLaHora(ocurrencia.fin);
      break;
    case "todo-el-dia":
      distintivo = (
        <Badge variant="hoy" className="h-7 px-2.5">
          <Chispas className="[&_path]:stroke-white dark:[&_path]:stroke-marca-tinta" />
          Hoy, todo el día
        </Badge>
      );
      detalle = "";
      break;
    case "mas-tarde":
      distintivo = (
        <Badge variant="outline" className="h-7 px-2.5">
          <ClockIcon aria-hidden />
          Hoy {aLasHora(ocurrencia.inicio)}
        </Badge>
      );
      detalle = dentroDe(momento.faltan);
      break;
  }

  return (
    <div
      data-momento={momento.estado}
      className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1"
    >
      {distintivo}
      {(detalle || cada) && (
        <span className="text-xs text-muted-foreground">
          {[detalle, cada].filter(Boolean).join(" · ")}
        </span>
      )}
    </div>
  );
}
