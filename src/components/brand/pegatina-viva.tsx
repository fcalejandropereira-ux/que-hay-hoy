"use client";

import { useEffect, useRef } from "react";

import { cn } from "cn";

import css from "./pegatina.module.css";

/**
 * Lo que la pegatina hace en el navegador. El dibujo llega ya hecho del
 * servidor como `children`: así las rutas del logo no viajan también en el
 * JavaScript.
 *
 * · **Mira al puntero.** Con ratón, se inclina un poco hacia donde está y la
 *   sombra se desplaza al revés. Solo cambia dos variables CSS por fotograma;
 *   el resto es una transición. En un móvil no hay puntero que seguir y no se
 *   escucha nada.
 * · **Se pulsa.** Es un enlace a lo de hoy: el logo pregunta «¿Qué hay hoy?»
 *   y pulsarlo lleva a la respuesta. Antes de bajar, las chispas saltan.
 *
 * Con `prefers-reduced-motion` no se inclina, no saltan las chispas y el
 * desplazamiento es instantáneo.
 */
export function PegatinaViva({
  destino,
  className,
  children,
}: {
  /** El id de la sección a la que lleva, sin `#`. */
  destino: string;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const conRaton = window.matchMedia("(hover: hover) and (pointer: fine)");
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!conRaton.matches || quieto.matches) return;

    let fotograma = 0;
    const limitar = (n: number) => Math.max(-1, Math.min(1, n));

    function mover(evento: PointerEvent) {
      cancelAnimationFrame(fotograma);
      fotograma = requestAnimationFrame(() => {
        if (!el) return;
        const caja = el.getBoundingClientRect();
        const x = (evento.clientX - (caja.left + caja.width / 2)) / caja.width;
        const y = (evento.clientY - (caja.top + caja.height / 2)) / caja.height;
        el.style.setProperty("--ix", limitar(x).toFixed(3));
        el.style.setProperty("--iy", limitar(y).toFixed(3));
      });
    }

    function soltar() {
      cancelAnimationFrame(fotograma);
      el?.style.setProperty("--ix", "0");
      el?.style.setProperty("--iy", "0");
    }

    window.addEventListener("pointermove", mover, { passive: true });
    document.documentElement.addEventListener("pointerleave", soltar);
    return () => {
      cancelAnimationFrame(fotograma);
      window.removeEventListener("pointermove", mover);
      document.documentElement.removeEventListener("pointerleave", soltar);
    };
  }, []);

  function alPulsar(evento: React.MouseEvent<HTMLAnchorElement>) {
    const seccion = document.getElementById(destino);
    // Sin la sección, que el enlace haga lo suyo.
    if (!seccion) return;
    evento.preventDefault();

    const quieto = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (!quieto) {
      ref.current
        ?.querySelectorAll<SVGElement>("[data-chispa]")
        .forEach((chispa) => {
          chispa.animate(
            [
              { transform: "scale(1)" },
              { transform: "scale(1.5)" },
              { transform: "scale(1)" },
            ],
            {
              duration: 560,
              delay: Number(chispa.dataset.chispa) * 70,
              easing: "cubic-bezier(.2,.9,.3,1.3)",
            },
          );
        });
    }

    window.setTimeout(
      () => {
        seccion.scrollIntoView({
          behavior: quieto ? "auto" : "smooth",
          block: "start",
        });
        // El foco va detrás, para que el teclado siga desde allí.
        seccion.focus({ preventScroll: true });
      },
      quieto ? 0 : 380,
    );
  }

  return (
    <a
      ref={ref}
      href={`#${destino}`}
      aria-label="Ver qué hay hoy"
      onClick={alPulsar}
      // Safari solo aplica `:active` si el elemento escucha el toque.
      onTouchStart={() => {}}
      className={cn(css.pegatina, className)}
    >
      {children}
    </a>
  );
}
