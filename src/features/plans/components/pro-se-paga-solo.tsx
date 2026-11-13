"use client";

import { useId, useState } from "react";

import { PRO_MONTHLY_PRICE } from "../utils";

const MINIMO = 1;
/** A partir de diez dólares la respuesta ya es «un cliente»: más no dice nada. */
const MAXIMO = 15;

/**
 * «¿Cuándo se paga solo Pro?»: una cuenta que el dueño hace con el dedo.
 *
 * Mueve la barra hasta lo que le deja, más o menos, un cliente, y la
 * pantalla le dice con cuántos clientes al mes Pro ya está pagado. Es la
 * pregunta que se hace cualquiera antes de pagar algo cada mes, contestada
 * con su propio número en vez de con un adjetivo.
 *
 * La forma —los controles a un lado y el resultado, destacado, al otro, que
 * cambia al instante— sale de la calculadora de precios de la biblioteca de
 * MotionSites (ADR 0040), vestida con lo de la casa. La cuenta es una
 * división y nada más: el precio sale de `PRO_MONTHLY_PRICE`, el mismo de
 * los planes, los correos y los términos, y no se compara con precios de
 * nadie, que habría que inventarse.
 *
 * Las cifras se escriben a mano y no con `Intl`: esto se pinta en el
 * servidor y otra vez en el navegador, y el texto de `Intl` depende de la
 * versión de cada motor (el error #418 de la hora, `lib/datetime.ts`).
 */
export function ProSePagaSolo() {
  const id = useId();
  const [ticket, setTicket] = useState(5);

  const clientes = Math.ceil(PRO_MONTHLY_PRICE / ticket);
  const centavosAlDia = Math.round((PRO_MONTHLY_PRICE / 30) * 100);
  // Dónde está el botón de la barra, para pintar de ámbar lo recorrido. El
  // botón mide 1,75 rem y no se sale de la barra: su centro va de 0,875 rem
  // a 100 % − 0,875 rem.
  const avance = (ticket - MINIMO) / (MAXIMO - MINIMO);

  return (
    <div className="grid overflow-hidden rounded-[1.75rem] bg-card text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset md:grid-cols-2">
      <div className="p-6 sm:p-8">
        <h3 className="text-2xl leading-tight font-black">
          ¿Cuándo se paga solo Pro?
        </h3>
        <p className="mt-1.5 text-[0.95rem] text-pretty text-muted-foreground">
          Mueve la barra hasta lo que te deja, más o menos, un cliente.
        </p>

        <div className="mt-7 flex items-baseline justify-between gap-3">
          <label htmlFor={id} className="text-sm font-bold">
            Un cliente te deja
          </label>
          <output
            htmlFor={id}
            className="font-display text-[2.25rem] leading-none font-black tracking-tight tabular-nums"
          >
            ${ticket}
          </output>
        </div>
        <input
          id={id}
          type="range"
          min={MINIMO}
          max={MAXIMO}
          step={1}
          value={ticket}
          onChange={(evento) => setTicket(Number(evento.target.value))}
          aria-valuetext={`${ticket} ${ticket === 1 ? "dólar" : "dólares"}`}
          style={
            {
              "--avance": `calc(${avance} * (100% - 1.75rem) + 0.875rem)`,
            } as React.CSSProperties
          }
          className="deslizador mt-2"
        />
        <div
          aria-hidden
          className="flex justify-between text-xs font-semibold text-muted-foreground tabular-nums"
        >
          <span>${MINIMO}</span>
          <span>${MAXIMO}</span>
        </div>
      </div>

      <div
        aria-live="polite"
        className="marca-grano flex flex-col justify-center bg-primary p-6 text-primary-foreground sm:p-8"
      >
        <p className="sello opacity-75">Pro ya está pagado con</p>
        <p className="mt-2 font-display text-[3.4rem] leading-[0.9] font-black tracking-[-0.04em] tabular-nums sm:text-[4rem]">
          {clientes} {clientes === 1 ? "cliente" : "clientes"}
        </p>
        <p className="mt-3 text-[1.05rem] leading-snug font-bold text-pretty">
          al mes que {clientes === 1 ? "te llegue" : "te lleguen"} por aquí. Del
          siguiente en adelante, todo es tuyo.
        </p>
        <p className="mt-4 text-sm text-pretty opacity-75">
          Pro cuesta ${PRO_MONTHLY_PRICE.toFixed(2)} al mes: {centavosAlDia}{" "}
          centavos al día. Es una cuenta, no una promesa de ventas.
        </p>
      </div>
    </div>
  );
}
