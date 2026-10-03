import { cn } from "cn";

import {
  LOGO_CHISPAS,
  LOGO_LETRAS,
  LOGO_LIENZO,
  LOGO_MANCHA,
} from "./logo-trazos";
import { PegatinaViva } from "./pegatina-viva";
import css from "./pegatina.module.css";

/**
 * El logo como una pegatina en el cartel de la portada: vectorial, con su
 * troquel blanco, la sombra dura de la etiqueta y un sol de rayos detrás.
 *
 * Es la única pieza de la web que enseña el logo grande, y por eso es
 * vectorial: nítido en cualquier pantalla, sin depender de que el PNG del
 * cliente aguante el aumento. El dibujo se pinta aquí, en el servidor; lo que
 * se mueve lo pone `PegatinaViva`.
 *
 * Es un enlace: el logo pregunta «¿Qué hay hoy?» y pulsarlo baja a la
 * respuesta (`destino`).
 */

/** Margen alrededor del lienzo para que quepan el troquel y la sombra. */
const MARGEN = { antes: 40, despues: 80 };
const VIEWBOX = [
  -MARGEN.antes,
  -MARGEN.antes,
  LOGO_LIENZO.ancho + MARGEN.antes + MARGEN.despues,
  LOGO_LIENZO.alto + MARGEN.antes + MARGEN.despues,
].join(" ");

/** Lo que el troquel sobresale de la silueta, por cada lado (×2). */
const TROQUEL = 44;

const RAYOS = 20;

export function Pegatina({
  destino,
  className,
}: {
  destino: string;
  className?: string;
}) {
  return (
    <PegatinaViva destino={destino} className={className}>
      <span aria-hidden className={css.rayos}>
        <Rayos />
      </span>

      <span aria-hidden className={css.inclina}>
        <span className={css.llega}>
          <svg
            viewBox={VIEWBOX}
            focusable="false"
            className={css.svg}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <g className={css.sombra}>
              <Silueta />
            </g>
            <g className={css.cara}>
              <g className={css.troquel}>
                <Silueta />
              </g>
              <path d={LOGO_MANCHA} className={css.mancha} />
              <path d={LOGO_LETRAS} className={css.letras} />
              {LOGO_CHISPAS.map((chispa, i) => (
                <line
                  key={i}
                  {...extremos(chispa)}
                  pathLength={1}
                  strokeWidth={chispa.grosor}
                  data-chispa={i}
                  style={{ "--i": i } as React.CSSProperties}
                  className={cn(
                    css.chispa,
                    chispa.color === "brasa" ? css.brasaColor : css.chispaColor,
                  )}
                />
              ))}
            </g>
          </svg>
        </span>
      </span>
    </PegatinaViva>
  );
}

/**
 * La forma entera, engordada lo que mide el troquel: la usan la sombra y el
 * borde blanco. Las chispas salen con su propia animación para que el
 * troquel no aparezca antes que ellas.
 */
function Silueta() {
  return (
    <>
      <path d={LOGO_MANCHA} strokeWidth={TROQUEL} />
      {LOGO_CHISPAS.map((chispa, i) => (
        <line
          key={i}
          {...extremos(chispa)}
          pathLength={1}
          strokeWidth={chispa.grosor + TROQUEL}
          data-chispa={i}
          style={{ "--i": i } as React.CSSProperties}
          className={css.chispa}
        />
      ))}
    </>
  );
}

function extremos(chispa: (typeof LOGO_CHISPAS)[number]) {
  return { x1: chispa.x1, y1: chispa.y1, x2: chispa.x2, y2: chispa.y2 };
}

/**
 * El sol de los carteles de feria: veinte rayos que salen del centro. Es SVG
 * y no un `conic-gradient` porque el degradado deja los bordes de cada rayo
 * dentados, y estos se ven grandes.
 */
function Rayos() {
  const paso = 360 / RAYOS;
  const ancho = paso / 2;
  const punta = (grados: number) => {
    const radianes = (grados * Math.PI) / 180;
    return `${(Math.cos(radianes) * 150).toFixed(2)} ${(Math.sin(radianes) * 150).toFixed(2)}`;
  };

  return (
    <svg viewBox="-100 -100 200 200" focusable="false" fill="currentColor">
      {Array.from({ length: RAYOS }, (_, i) => {
        const centro = i * paso;
        return (
          <path
            key={i}
            d={`M0 0L${punta(centro - ancho / 2)}L${punta(centro + ancho / 2)}Z`}
          />
        );
      })}
    </svg>
  );
}
