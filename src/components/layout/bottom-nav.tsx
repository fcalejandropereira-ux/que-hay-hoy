"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  HomeIcon,
  LayoutGridIcon,
  SearchIcon,
  StoreIcon,
  UserRoundIcon,
} from "lucide-react";
import { cn } from "cn";

import { LOGO_CHISPAS, LOGO_MANCHA } from "@/components/brand/logo-trazos";

import { seccionDe, type Seccion } from "./nav-items";

/**
 * La barra de abajo del móvil, como la de cualquier aplicación, pero de la
 * casa: una pieza de tinta que flota sobre el papel, con la mancha ámbar del
 * logo en el centro. **«Hoy» es el botón grande** porque es el producto:
 * lo que pasa hoy en la ciudad, a un toque desde cualquier pantalla.
 *
 * · La pestaña activa se marca con un filo ámbar que **se desliza** de una a
 *   otra (una transición de CSS sobre `--i`): se ve de dónde se viene.
 * · Al bajar leyendo, la barra **se aparta** y vuelve en cuanto se sube un
 *   poco, para no comerse la pantalla de un móvil pequeño.
 * · Al tocar una pestaña cuya página todavía no ha llegado, su icono late
 *   hasta que llega (ADR 0035): el toque se ha notado aunque la red sea
 *   lenta.
 *
 * Solo en pantallas estrechas: en un ordenador la navegación está arriba.
 * Desaparece sola en las pantallas que ponen su propia barra de acciones
 * (`data-barra-acciones`, ver `globals.css`). No se mueve al cambiar de
 * pantalla (`view-transition-name: pestanas`).
 */
type Item = {
  seccion: Seccion;
  href: string;
  label: string;
  icono: React.ReactNode;
};

export function BottomNav({ conSesion }: { conSesion: boolean }) {
  const activa = seccionDe(usePathname(), conSesion);
  const oculta = useSeAparta();

  const lados: [Item, Item, Item, Item] = [
    { seccion: "inicio", href: "/", label: "Inicio", icono: <HomeIcon /> },
    {
      seccion: "buscar",
      href: "/buscar",
      label: "Buscar",
      icono: <SearchIcon />,
    },
    {
      seccion: "negocios",
      href: "/negocios",
      label: "Negocios",
      icono: <StoreIcon />,
    },
    // Para mirar no hace falta cuenta, así que el visitante no ve un
    // «Entrar»: el dueño de un negocio entra desde «Soy un negocio», arriba
    // (ADR 0038).
    conSesion
      ? {
          seccion: "cuenta",
          href: "/perfil",
          label: "Cuenta",
          icono: <UserRoundIcon />,
        }
      : {
          seccion: "categorias",
          href: "/categorias",
          label: "Categorías",
          icono: <LayoutGridIcon />,
        },
  ];

  // Las cinco posiciones, con «Hoy» en la del medio (2). «Categorías» y
  // «Cuenta» comparten la última: nunca salen las dos.
  const posicion: Record<Seccion, number> = {
    inicio: 0,
    buscar: 1,
    hoy: 2,
    negocios: 3,
    categorias: 4,
    cuenta: 4,
  };
  const indice = activa ? posicion[activa] : -1;

  return (
    <nav
      aria-label="Navegación principal"
      data-barra-navegacion
      data-no-imprimir
      data-oculta={oculta || undefined}
      style={{ viewTransitionName: "pestanas" }}
      className="pestanas fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 md:hidden"
    >
      <div className="dark relative mx-auto max-w-md rounded-[1.75rem] bg-background text-foreground shadow-flotante">
        {/* El filo que se desliza encima de la pestaña activa. Con «Hoy»
            activa no se pinta: la mancha ya lo dice. */}
        <span
          aria-hidden
          style={{ "--i": indice } as React.CSSProperties}
          className={cn(
            "absolute top-0 left-[calc(var(--i)*20%+10%)] h-[3px] w-7 -translate-x-1/2 rounded-b-full bg-marca-ambar transition-[left,opacity] duration-500 ease-muelle",
            (indice < 0 || indice === 2) && "opacity-0",
          )}
        />

        <ul className="grid h-16 grid-cols-5 items-stretch">
          {lados.slice(0, 2).map((item) => (
            <Pestana
              key={item.seccion}
              item={item}
              activa={item.seccion === activa}
            />
          ))}
          <li className="relative">
            <BotonHoy activa={activa === "hoy"} />
          </li>
          {lados.slice(2).map((item) => (
            <Pestana
              key={item.seccion}
              item={item}
              activa={item.seccion === activa}
            />
          ))}
        </ul>
      </div>
    </nav>
  );
}

function Pestana({ item, activa }: { item: Item; activa: boolean }) {
  return (
    <li>
      <Link
        href={item.href}
        aria-current={activa ? "page" : undefined}
        className="pulsable flex h-full flex-col items-center justify-center gap-1 text-[0.68rem] font-bold"
      >
        <Icono activa={activa}>{item.icono}</Icono>
        <span
          className={cn(
            "transition-colors duration-300",
            activa ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {item.label}
        </span>
      </Link>
    </li>
  );
}

/**
 * El icono de cada pestaña. Al tocarla, si la página todavía no ha llegado,
 * late hasta que llega. Con la página ya precargada no llega a verse.
 */
function Icono({
  activa,
  children,
}: {
  activa: boolean;
  children: React.ReactNode;
}) {
  const { pending } = useLinkStatus();

  return (
    <span
      className={cn(
        "flex items-center justify-center transition-[color,scale] duration-300 ease-muelle [&_svg]:size-[1.4rem]",
        activa
          ? "scale-110 text-marca-ambar [&_svg]:stroke-[2.4]"
          : "text-muted-foreground [&_svg]:stroke-2",
        pending && "animate-pulse text-foreground motion-reduce:animate-none",
      )}
    >
      {children}
    </span>
  );
}

/**
 * «Hoy»: la mancha del logo —la de verdad, trazada en vectores
 * (`logo-trazos.ts`)— en ámbar y con sus tres chispas, asomando por encima
 * de la barra. Activa, se queda hundida y las chispas laten.
 */
function BotonHoy({ activa }: { activa: boolean }) {
  return (
    <Link
      href="/hoy"
      aria-current={activa ? "page" : undefined}
      aria-label="Solo hoy"
      className="group absolute inset-x-0 -top-5 mx-auto block w-[4.4rem] rounded-full outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      <span className="pulsable relative block aspect-square w-full">
        <svg
          viewBox="-40 -10 1220 1220"
          aria-hidden
          className={cn(
            "absolute inset-0 size-full overflow-visible transition-[translate,rotate,filter] duration-500 ease-muelle",
            // Activa, se enciende: el resplandor ámbar de un rótulo.
            activa
              ? "translate-y-0.5 drop-shadow-[0_0_14px_color-mix(in_oklab,var(--marca-ambar)_65%,transparent)]"
              : "drop-shadow-[0_6px_10px_rgb(0_0_0/0.5)] group-hover:-rotate-3",
          )}
        >
          <path
            d={LOGO_MANCHA}
            fill="var(--marca-ambar)"
            stroke="var(--marca-tinta)"
            strokeWidth="36"
          />
          <g
            strokeLinecap="round"
            className={cn(activa && "marca-latido")}
            style={{ transformOrigin: "900px 250px" }}
          >
            {LOGO_CHISPAS.map((chispa, i) => (
              <line
                key={i}
                x1={chispa.x1}
                y1={chispa.y1}
                x2={chispa.x2}
                y2={chispa.y2}
                strokeWidth={chispa.grosor}
                stroke={
                  chispa.color === "brasa"
                    ? "var(--marca-brasa)"
                    : "var(--marca-chispa)"
                }
              />
            ))}
          </g>
        </svg>
        {/* El centro de la mancha, no el del dibujo: las chispas tiran a la
            derecha y arriba. */}
        <span className="absolute top-[56%] left-[46%] -translate-x-1/2 -translate-y-1/2 font-display text-[1.1rem] leading-none font-black tracking-tight text-marca-tinta">
          Hoy
        </span>
      </span>
    </Link>
  );
}

/**
 * Si la barra debe apartarse: al bajar más de un poco, sí; al subir, en
 * cuanto se suba. Se escucha el scroll de forma pasiva y se decide una vez
 * por fotograma.
 */
function useSeAparta(): boolean {
  const [oculta, setOculta] = useState(false);
  const ultima = useRef(0);

  useEffect(() => {
    let fotograma = 0;
    function alDesplazar() {
      cancelAnimationFrame(fotograma);
      fotograma = requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - ultima.current;
        if (Math.abs(delta) < 6) return;
        // Cerca del principio o del final, siempre a la vista.
        const alFinal =
          window.innerHeight + y >= document.documentElement.scrollHeight - 80;
        setOculta(delta > 0 && y > 160 && !alFinal);
        ultima.current = y;
      });
    }
    window.addEventListener("scroll", alDesplazar, { passive: true });
    return () => {
      cancelAnimationFrame(fotograma);
      window.removeEventListener("scroll", alDesplazar);
    };
  }, []);

  return oculta;
}
