import { cn } from "cn";

import { siteConfig } from "@/config/site";
import {
  faseDeLaLuna,
  proximasFechas,
  refranDelDia,
  type FechaSenalada,
} from "@/lib/almanaque";
import { cityDate, formatWeekdayDay } from "@/lib/datetime";

import css from "./dorso.module.css";

/**
 * Al dorso de la hoja: lo que un almanaque de taco trae por detrás.
 *
 * La hoja de la portada es la cara —el día, la hora, lo que hay—, y quien ha
 * arrancado una sabe que detrás viene lo otro: **el refrán del día**, **la
 * luna** y **las fechas señaladas** que vienen. Cierra la portada, después
 * de lo que hay hoy y de lo de mañana, y cambia cada día aunque ningún
 * negocio haya publicado: es contenido de la casa (ADR 0040).
 *
 * Todo sale de la fecha (`lib/almanaque.ts`): ni servicios externos ni
 * JavaScript en el navegador. El borde de arriba es la perforación por donde
 * se arrancó; es papel impreso, así que sus colores son las semillas de la
 * marca y no cambian de noche, como la hoja.
 */
export function DorsoDeLaHoja({
  ahora,
  className,
}: {
  ahora: Date;
  className?: string;
}) {
  const hoy = cityDate(ahora);
  const luna = faseDeLaLuna(hoy, siteConfig.city.utcOffsetMinutes);
  const fechas = proximasFechas(hoy, 2);

  return (
    <section
      aria-labelledby="dorso-titulo"
      className={cn(css.sombra, className)}
    >
      <div
        className={cn(
          css.papel,
          // `@container`: lo de abajo va en dos columnas cuando la hoja es
          // ancha (una tableta) y apilado cuando es estrecha (el móvil, o
          // al lado de «Para negocios» en el ordenador). Lo decide el ancho
          // de la hoja, no el de la pantalla.
          "@container flex h-full flex-col rounded-[1.75rem] bg-marca-papel px-6 pt-8 pb-6 text-marca-tinta sm:px-8",
        )}
      >
        <h2 id="dorso-titulo" className="sello text-marca-tinta/55">
          Al dorso de la hoja
        </h2>

        <figure className="mt-4 pb-5">
          <blockquote className="font-display text-[1.7rem] leading-[1.08] font-black tracking-[-0.025em] text-balance sm:text-[2rem]">
            «{refranDelDia(hoy)}»
          </blockquote>
          <figcaption className="mt-2.5 text-sm font-semibold text-marca-tinta/55">
            El refrán de hoy
          </figcaption>
        </figure>

        <div
          className={cn(
            css.renglon,
            "mt-auto grid gap-x-10 gap-y-4 pt-5 @lg:grid-cols-[auto_minmax(0,1fr)] @lg:items-center",
          )}
        >
          <p className="flex items-center gap-3">
            <Luna ciclo={luna.ciclo} />
            <span className="leading-tight">
              <span className="block font-display text-[1.05rem] font-black">
                {luna.nombre}
              </span>
              <span className="block text-sm font-semibold text-marca-tinta/55">
                Esta noche
              </span>
            </span>
          </p>

          {/* Dos columnas compartidas por las dos filas (`subgrid`): «En 8
              días» y «En 15 días» no miden lo mismo, y los nombres tienen
              que empezar a la misma altura. */}
          <ul className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-2.5">
            {fechas.map((fecha) => (
              <li
                key={fecha.dia}
                className="col-span-2 grid grid-cols-subgrid items-baseline leading-tight"
              >
                <span className="font-display text-[1.05rem] font-black whitespace-nowrap tabular-nums">
                  {cuantoFalta(fecha)}
                </span>
                <span className="min-w-0">
                  <span className="block text-[0.95rem] font-bold">
                    {fecha.nombre}
                  </span>
                  <span className="block text-sm font-semibold text-marca-tinta/55">
                    {formatWeekdayDay(fecha.dia)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function cuantoFalta({ faltan }: FechaSenalada): string {
  if (faltan === 0) return "Hoy";
  if (faltan === 1) return "Mañana";
  return `En ${faltan} días`;
}

/**
 * La luna de esta noche, dibujada con su fase de verdad: un disco de tinta
 * con la parte iluminada en ámbar. El borde de la luz es media elipse que se
 * estrecha hasta ser una línea en los cuartos y se abre hacia el otro lado
 * después. Creciente, la luz va a la derecha, como se dibuja en los
 * almanaques.
 */
function Luna({ ciclo }: { ciclo: number }) {
  const R = 10;
  const C = 12;
  const rx = Math.abs(Math.cos(ciclo * 2 * Math.PI)) * R;
  const creciente = ciclo < 0.5;
  // Por qué lado pasa el borde de la luz al volver de abajo a arriba.
  const porLaDerecha = ciclo < 0.25 || (ciclo >= 0.5 && ciclo < 0.75);
  const luz = [
    `M ${C} ${C - R}`,
    `A ${R} ${R} 0 0 ${creciente ? 1 : 0} ${C} ${C + R}`,
    `A ${rx.toFixed(2)} ${R} 0 0 ${porLaDerecha ? 0 : 1} ${C} ${C - R}`,
    "Z",
  ].join(" ");

  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      focusable="false"
      className="size-11 shrink-0"
    >
      <circle cx={C} cy={C} r={R} fill="var(--marca-tinta)" />
      <path d={luz} fill="var(--marca-ambar)" />
      <circle
        cx={C}
        cy={C}
        r={R}
        fill="none"
        stroke="var(--marca-tinta)"
        strokeWidth="1.5"
      />
    </svg>
  );
}
