"use client";

import { useEffect, useState } from "react";

import { cn } from "cn";

import { BotonVolver } from "@/components/layout/cabecera-viva";
import { ShareButton } from "@/components/share/share-button";

/**
 * La cabecera de las pantallas con foto arriba en el móvil —el perfil de un
 * negocio, una publicación—, que sustituye a la del sitio.
 *
 * Sobre la foto son dos botones redondos —volver y compartir— y la foto se
 * ve entera. Al bajar, cuando la foto se va por arriba, la barra se vuelve
 * de papel y lleva el título: siempre se sabe dónde se está. La decide un
 * `IntersectionObserver` sobre el final de la foto (`[data-fin-portada]`),
 * no un oyente de scroll.
 *
 * La cabecera del sitio se esconde en esta pantalla con CSS
 * (`[data-cabecera-propia]`, ver `globals.css`).
 */
export function CabeceraFlotante({
  titulo,
  volver,
  compartir,
}: {
  titulo: string;
  volver: string;
  compartir: { path: string; titulo: string; texto: string };
}) {
  const [solida, setSolida] = useState(false);

  useEffect(() => {
    const fin = document.querySelector("[data-fin-portada]");
    if (!fin) return;
    const observador = new IntersectionObserver(
      ([entrada]) => setSolida(!entrada.isIntersecting),
      { rootMargin: "-56px 0px 0px 0px" },
    );
    observador.observe(fin);
    return () => observador.disconnect();
  }, []);

  const boton = cn(
    "transition-[background-color,box-shadow] duration-300",
    solida
      ? "bg-transparent shadow-none"
      : "bg-marca-papel/90 text-marca-tinta shadow-tarjeta backdrop-blur",
  );

  return (
    <div
      data-cabecera-propia
      data-no-imprimir
      className={cn(
        "fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-1 px-3 transition-[background-color,border-color] duration-300 md:hidden",
        solida
          ? "cabecera border-b"
          : "border-b border-transparent bg-transparent",
      )}
    >
      <BotonVolver href={volver} className={cn("size-10", boton)} />
      <p
        aria-hidden
        className={cn(
          "min-w-0 flex-1 truncate font-display text-[1.05rem] font-black tracking-tight transition-[opacity,translate] duration-300 ease-salida",
          solida ? "opacity-100" : "translate-y-1.5 opacity-0",
        )}
      >
        {titulo}
      </p>
      <ShareButton
        path={compartir.path}
        titulo={compartir.titulo}
        texto={compartir.texto}
        soloIcono
        variant="ghost"
        size="icon"
        className={cn("size-10 rounded-full", boton)}
      />
    </div>
  );
}
