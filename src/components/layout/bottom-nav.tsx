"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

import { HomeIcon, SearchIcon, StoreIcon, UserIcon } from "lucide-react";
import { cn } from "cn";

import { Chispas } from "@/components/brand/logo";

import { seccionDe, type Seccion } from "./nav-items";

/**
 * La barra de abajo del móvil, como la de cualquier aplicación.
 *
 * Es donde está el pulgar. Antes, la navegación vivía en la cabecera y en un
 * móvil de 360 px no cabía: «Categorías» se escondía y había que adivinar que
 * existía. Aquí caben las cinco secciones, cada una con su icono y su nombre,
 * y la activa se marca con la pastilla ámbar de la marca.
 *
 * Solo en pantallas estrechas: en un ordenador la navegación está arriba.
 * Desaparece sola en las pantallas que ponen su propia barra de acciones
 * (`data-barra-acciones`, ver `globals.css`).
 */
export function BottomNav({ conSesion }: { conSesion: boolean }) {
  const activa = seccionDe(usePathname());

  const items: {
    seccion: Seccion;
    href: string;
    label: string;
    icono: React.ReactNode;
  }[] = [
    { seccion: "inicio", href: "/", label: "Inicio", icono: <HomeIcon /> },
    {
      seccion: "hoy",
      href: "/hoy",
      label: "Hoy",
      icono: <Chispas className="size-5" />,
    },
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
      icono: <UserIcon />,
    },
  ];

  return (
    <nav
      aria-label="Navegación principal"
      data-barra-navegacion
      data-no-imprimir
      className="pb-seguro fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/92 backdrop-blur-xl md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5 px-1">
        {items.map((item) => {
          const esActiva = item.seccion === activa;
          return (
            <li key={item.seccion}>
              <Link
                href={item.href}
                aria-current={esActiva ? "page" : undefined}
                className="flex flex-col items-center gap-0.5 pt-2 pb-1 text-[0.68rem] font-semibold"
              >
                <Pastilla activa={esActiva}>{item.icono}</Pastilla>
                <span
                  className={
                    esActiva ? "text-foreground" : "text-muted-foreground"
                  }
                >
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * El icono de cada pestaña. Al tocarla, si la página todavía no ha llegado,
 * su pastilla late hasta que llega: el toque se ha notado aunque la red sea
 * lenta. Con la página ya precargada no llega a verse (ADR 0035).
 */
function Pastilla({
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
        "flex h-8 w-14 items-center justify-center rounded-full transition-colors [&_svg]:size-5",
        activa ? "bg-primary text-primary-foreground" : "text-muted-foreground",
        pending &&
          "animate-pulse bg-accent text-foreground motion-reduce:animate-none",
      )}
    >
      {children}
    </span>
  );
}
