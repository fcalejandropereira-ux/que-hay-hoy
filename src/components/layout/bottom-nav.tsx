"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { HomeIcon, SearchIcon, StoreIcon, UserRoundIcon } from "lucide-react";
import { cn } from "cn";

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
  const activa = seccionDe(usePathname());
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
    {
      seccion: "cuenta",
      href: conSesion ? "/perfil" : "/login",
      label: conSesion ? "Cuenta" : "Entrar",
      icono: <UserRoundIcon />,
    },
  ];

  // Las cinco posiciones, con «Hoy» en la del medio (2).
  const posicion: Record<Seccion, number> = {
    inicio: 0,
    buscar: 1,
    hoy: 2,
    negocios: 3,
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
 * «Hoy»: la mancha del logo, en ámbar y con sus tres chispas, asomando por
 * encima de la barra. Activa, la mancha se queda hundida y las chispas
 * laten.
 */
function BotonHoy({ activa }: { activa: boolean }) {
  return (
    <Link
      href="/hoy"
      aria-current={activa ? "page" : undefined}
      aria-label="Solo hoy"
      className="group absolute inset-x-0 -top-4 mx-auto flex w-[4.4rem] flex-col items-center outline-none"
    >
      <span
        className={cn(
          "pulsable relative flex h-[3.85rem] w-[4.4rem] items-center justify-center",
          "transition-transform duration-500 ease-muelle group-focus-visible:ring-3 group-focus-visible:ring-ring/60",
        )}
      >
        <svg
          viewBox="0 0 88 77"
          aria-hidden
          className={cn(
            "absolute inset-0 size-full overflow-visible drop-shadow-[0_6px_10px_rgb(0_0_0/0.45)] transition-transform duration-500 ease-muelle",
            activa ? "scale-95" : "group-hover:-rotate-3",
          )}
        >
          {/* La mancha: la silueta del logo, simplificada a esta escala. */}
          <path
            d="M44 4C62 2 80 12 84 32C88 52 76 72 52 75C30 78 8 70 4 49C0 27 22 6 44 4Z"
            fill="var(--marca-ambar)"
            stroke="var(--marca-tinta)"
            strokeWidth="2.5"
          />
          <g
            strokeLinecap="round"
            strokeWidth="5"
            className={cn(activa && "marca-latido")}
            style={{ transformOrigin: "70px 14px" }}
          >
            <path d="M64 12 L68 2" stroke="var(--marca-chispa)" />
            <path d="M71 16 L79 9" stroke="var(--marca-brasa)" />
            <path d="M74 23 L84 20" stroke="var(--marca-chispa)" />
          </g>
        </svg>
        <span className="relative mt-1 font-display text-[1.05rem] leading-none font-black tracking-tight text-marca-tinta">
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
