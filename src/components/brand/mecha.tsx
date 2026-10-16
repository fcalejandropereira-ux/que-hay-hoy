"use client";

import { useEffect, useState } from "react";

import { cn } from "cn";

import { cityDayRange } from "@/lib/datetime";

import css from "./hoja.module.css";

const DIA_MS = 24 * 60 * 60 * 1000;

/**
 * La mecha del día: la perforación de la hoja, ardiendo.
 *
 * Va de la medianoche a la medianoche. Por delante de la chispa, la mecha
 * —tinta trenzada con un hilo ámbar— es lo que queda de hoy; por detrás, ya
 * quemada, deja a la vista la perforación chamuscada por donde se arrancará
 * la hoja. Lo que queda es lo oscuro y lo que pasó es ceniza: al revés que
 * una barra de progreso, para que nadie la lea como una. La chispa es la del
 * logo, la que en toda la web significa «se acaba hoy». Debajo, en palabras,
 * cuánto queda.
 *
 * Las marcas ámbar son la hora de lo que pasa hoy (`marcas`, instantes ISO):
 * delante de la chispa, lo que viene; detrás, lo que ya empezó.
 *
 * Como `Reloj`, empieza por el instante con el que pintó el servidor, para
 * que los dos HTML coincidan, y se pone al día cada 15 segundos. El día es el
 * de ese primer instante: si la página sigue abierta pasada la medianoche, la
 * mecha se queda consumida en vez de empezar otra encima de la fecha de ayer.
 *
 * `consumida` es la de la hoja de ayer: quemada entera y sin chispa.
 */
export function Mecha({
  inicial,
  marcas = [],
  consumida = false,
}: {
  /** El instante con el que pintó el servidor, en ISO. */
  inicial: string;
  marcas?: string[];
  consumida?: boolean;
}) {
  const [instante, setInstante] = useState(inicial);

  useEffect(() => {
    if (consumida) return;
    const id = window.setInterval(
      () => setInstante(new Date().toISOString()),
      15_000,
    );
    return () => window.clearInterval(id);
  }, [consumida]);

  const inicio = Date.parse(cityDayRange(new Date(inicial)).start);
  // Lo más reciente de los dos: si la portada se vuelve a pedir al servidor
  // (`RefrescarAlVolver`), llega un `inicial` nuevo y el estado todavía
  // guarda el instante del último tic.
  const ahora = Math.max(Date.parse(instante), Date.parse(inicial));
  const hecho = consumida ? 1 : fraccion(ahora - inicio);
  const quedan = Math.ceil((inicio + DIA_MS - ahora) / 60_000);

  const posiciones = [
    ...new Set(marcas.map((iso) => fraccion(Date.parse(iso) - inicio))),
  ]
    .filter((x) => x > 0 && x < 1)
    .slice(0, 12);

  return (
    <span className={css.tiempo}>
      <span
        aria-hidden
        className={cn(css.mecha, consumida && css.consumida)}
        style={{ "--hecho": hecho } as React.CSSProperties}
      >
        <span className={css.ceniza} />
        <span className={css.cuerda} />
        {posiciones.map((x) => (
          <span
            key={x}
            className={css.marca}
            style={{ "--x": x } as React.CSSProperties}
          />
        ))}
        {hecho < 1 && (
          <span className={css.chispa}>
            <span className={css.ascua} />
            {/* Las tres chispas del logo (`Chispas`), una por una para que
                cada una chisporrotee a su ritmo. Salen de la esquina de
                abajo a la izquierda, que es donde está la ascua. */}
            <svg viewBox="0 0 24 24" fill="none" className={css.rayos}>
              <g strokeLinecap="round" strokeWidth="2.6">
                <path d="M8.5 11 L11.4 3.4" stroke="var(--marca-chispa)" />
                <path d="M13.2 13.6 L18.9 8.6" stroke="var(--marca-brasa)" />
                <path d="M15.4 18.6 L22.4 16.4" stroke="var(--marca-chispa)" />
              </g>
            </svg>
            <span className={css.pavesa} />
            <span className={css.pavesa} />
            <span className={css.pavesa} />
          </span>
        )}
      </span>
      <span className={css.quedan}>
        {consumida ? "Se acabó el día." : <Quedan minutos={quedan} />}
      </span>
    </span>
  );
}

/** «Quedan 5 h 20 min de hoy», o lo que corresponda. */
function Quedan({ minutos }: { minutos: number }) {
  if (minutos <= 0) return <>Hoy ya se acabó.</>;

  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  const cuanto =
    horas === 0
      ? `${resto} min`
      : resto === 0
        ? `${horas} h`
        : `${horas} h ${resto} min`;
  const verbo =
    horas === 1 || (horas === 0 && resto === 1) ? "Queda" : "Quedan";

  return (
    <>
      {verbo} <strong>{cuanto}</strong> de hoy
    </>
  );
}

function fraccion(ms: number): number {
  return Math.min(1, Math.max(0, ms / DIA_MS));
}
