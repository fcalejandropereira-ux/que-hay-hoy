"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { ChevronLeftIcon } from "lucide-react";
import { cn } from "cn";

import { volverDesde } from "./nav-items";

/**
 * Lo que la cabecera del móvil hace en el navegador.
 *
 * · **Volver.** En una pantalla de detalle, la flecha vuelve a donde se
 *   estaba (`router.back()`, con el scroll donde se dejó) si se llegó
 *   navegando por la web, y si se entró directo desde un enlace compartido,
 *   sube a la pantalla de arriba: un enlace de WhatsApp no deja a nadie sin
 *   salida.
 * · **El título que se pliega.** Cuando el titular grande de la pantalla
 *   (`[data-titulo]`) se va por arriba al bajar, su texto aparece pequeño en
 *   la cabecera, como en las aplicaciones del teléfono. Lo vigila un
 *   `IntersectionObserver`: nada se calcula mientras se hace scroll.
 */

/** Cuántas pantallas se han visto en esta pestaña, para saber si hay atrás. */
let pantallasVistas = 0;

export function CabeceraViva({
  logo,
  className,
}: {
  /** El logo y el nombre, para las pantallas de primer nivel. */
  logo: React.ReactNode;
  className?: string;
}) {
  const pathname = usePathname();
  const [titulo, setTitulo] = useState<string | null>(null);
  const [plegado, setPlegado] = useState(false);
  const volver = volverDesde(pathname);

  useEffect(() => {
    pantallasVistas += 1;
  }, [pathname]);

  useEffect(() => {
    // El titular marcado (`data-titulo`) o, si no hay, el `h1` visible de
    // la pantalla. En Inicio el `h1` es solo para lectores de pantalla en el
    // móvil, y ahí manda el logo.
    const marcado = document.querySelector<HTMLElement>("[data-titulo]");
    const h1 = document.querySelector<HTMLElement>("main h1");
    const elemento =
      marcado ??
      (h1 && h1.getBoundingClientRect().width > 4 && pathname !== "/"
        ? h1
        : null);
    const texto =
      elemento?.dataset.titulo || elemento?.textContent?.trim() || null;
    // Se decide después de pintar: el titular es de la pantalla nueva, que
    // el layout no conoce.
    const id = requestAnimationFrame(() => {
      setPlegado(false);
      setTitulo(texto);
    });
    if (!elemento) return () => cancelAnimationFrame(id);

    const observador = new IntersectionObserver(
      ([entrada]) => setPlegado(!entrada.isIntersecting),
      // La cabecera mide 56 px: el titular «se ha ido» cuando pasa por
      // debajo de ella, no cuando sale de la pantalla.
      { rootMargin: "-56px 0px 0px 0px" },
    );
    observador.observe(elemento);
    return () => {
      cancelAnimationFrame(id);
      observador.disconnect();
    };
  }, [pathname]);

  return (
    <div
      className={cn(
        "relative flex min-w-0 flex-1 items-center gap-1",
        className,
      )}
    >
      {volver ? (
        <BotonVolver href={volver} className="-ml-2" />
      ) : (
        <span
          className={cn(
            "flex min-w-0 items-center transition-opacity duration-300",
            plegado && titulo && "pointer-events-none opacity-0",
          )}
        >
          {logo}
        </span>
      )}

      {titulo && (
        <p
          aria-hidden
          className={cn(
            "min-w-0 truncate font-display text-[1.05rem] font-black tracking-tight transition-[opacity,translate] duration-300 ease-salida",
            plegado
              ? "opacity-100"
              : "pointer-events-none translate-y-1.5 opacity-0",
            // Con logo, el título plegado lo sustituye en vez de ir al lado.
            !volver && "absolute left-0 max-w-[85%]",
          )}
        >
          {titulo}
        </p>
      )}
    </div>
  );
}

/**
 * La flecha de volver. Si se llegó navegando por la web, vuelve de verdad;
 * si no, lleva a `href`, la pantalla de arriba.
 */
export function BotonVolver({
  href,
  className,
}: {
  href: string;
  className?: string;
}) {
  const router = useRouter();

  function alVolver(evento: React.MouseEvent<HTMLAnchorElement>) {
    if (pantallasVistas > 1) {
      evento.preventDefault();
      router.back();
    }
  }

  return (
    <Link
      href={href}
      onClick={alVolver}
      transitionTypes={["vuelve"]}
      aria-label="Volver"
      className={cn(
        "pulsable flex size-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-muted",
        className,
      )}
    >
      <ChevronLeftIcon className="size-6" strokeWidth={2.4} aria-hidden />
    </Link>
  );
}
