"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { cn } from "cn";

/**
 * Las pestañas del perfil —Hoy, Catálogo, Información—, pegadas arriba al
 * bajar. No cambian de pantalla: llevan a cada sección y se marcan solas
 * según la que se está leyendo, con un subrayado ámbar que **se desliza** de
 * una a otra.
 *
 * Son enlaces a anclas (`#hoy`, `#catalogo`, `#info`): sin JavaScript
 * siguen funcionando, y el enlace se puede compartir.
 */
export function PestanasPerfil({
  secciones,
  className,
}: {
  /** `soloMovil`: la sección está al lado en el ordenador, sin pestaña. */
  secciones: { id: string; label: string; n?: number; soloMovil?: boolean }[];
  className?: string;
}) {
  const [activa, setActiva] = useState(secciones[0]?.id);
  const enlaces = useRef(new Map<string, HTMLAnchorElement>());
  const [filo, setFilo] = useState<{ x: number; ancho: number } | null>(null);

  // La sección activa es la que ocupa la franja de arriba de la pantalla.
  useEffect(() => {
    const visibles = new Map<string, boolean>();
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          visibles.set(entrada.target.id, entrada.isIntersecting);
        }
        const primera = secciones.find((s) => visibles.get(s.id));
        if (primera) {
          setActiva(primera.id);
          return;
        }
        // Ninguna en la franja y la primera todavía por debajo: se ha vuelto
        // arriba del todo. Sin esto, la pestaña se quedaba en la última
        // sección leída («Información») con el perfil otra vez al principio.
        const inicio = secciones[0] && document.getElementById(secciones[0].id);
        if (inicio && inicio.getBoundingClientRect().top > 130) {
          setActiva(secciones[0].id);
        }
      },
      { rootMargin: "-130px 0px -55% 0px" },
    );
    for (const seccion of secciones) {
      const elemento = document.getElementById(seccion.id);
      if (elemento) observador.observe(elemento);
    }
    return () => observador.disconnect();
  }, [secciones]);

  useLayoutEffect(() => {
    const enlace = activa ? enlaces.current.get(activa) : undefined;
    if (enlace) setFilo({ x: enlace.offsetLeft, ancho: enlace.offsetWidth });
  }, [activa]);

  function ir(evento: React.MouseEvent<HTMLAnchorElement>, id: string) {
    const destino = document.getElementById(id);
    if (!destino) return;
    evento.preventDefault();
    const quieto = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    destino.scrollIntoView({ behavior: quieto ? "auto" : "smooth" });
    history.replaceState(null, "", `#${id}`);
    setActiva(id);
  }

  return (
    <nav
      aria-label="Secciones del perfil"
      className={cn(
        "cabecera sticky top-14 z-30 -mx-4 border-b px-4 sm:-mx-6 sm:px-6 md:top-16",
        className,
      )}
    >
      <ul className="relative flex [scrollbar-width:none] gap-1 overflow-x-auto">
        {secciones.map((seccion) => (
          <li
            key={seccion.id}
            className={cn("shrink-0", seccion.soloMovil && "lg:hidden")}
          >
            <a
              ref={(el) => {
                if (el) enlaces.current.set(seccion.id, el);
              }}
              href={`#${seccion.id}`}
              onClick={(evento) => ir(evento, seccion.id)}
              aria-current={activa === seccion.id ? "true" : undefined}
              className={cn(
                "flex h-12 items-center gap-1.5 px-3 text-[0.95rem] font-extrabold transition-colors",
                activa === seccion.id
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {seccion.label}
              {seccion.n ? (
                <span className="rounded-full bg-secondary px-1.5 text-xs text-secondary-foreground tabular-nums">
                  {seccion.n}
                </span>
              ) : null}
            </a>
          </li>
        ))}
        {filo && (
          <span
            aria-hidden
            style={{ translate: `${filo.x}px 0`, width: filo.ancho }}
            className="absolute bottom-0 left-0 h-[3px] rounded-t-full bg-marca-ambar transition-[translate,width] duration-500 ease-muelle"
          />
        )}
      </ul>
    </nav>
  );
}
