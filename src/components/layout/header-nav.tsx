"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "cn";

import { Chispas } from "@/components/brand/logo";

/**
 * La navegación de la cabecera en el ordenador. Es de cliente solo para
 * saber en qué sección se está y marcarla; los enlaces funcionan igual sin
 * JavaScript.
 *
 * La sección activa se subraya con el trazo ámbar del rotulador, el mismo
 * de los titulares. En la barra del móvil, que tiene cinco huecos, las
 * categorías cuentan como parte de «Negocios»; aquí son dos enlaces.
 */
const ENLACES: {
  href: string;
  label: string;
  activa: (pathname: string) => boolean;
  chispa?: boolean;
}[] = [
  { href: "/", label: "Inicio", activa: (p) => p === "/" },
  {
    href: "/hoy",
    label: "Solo hoy",
    activa: (p) => p.startsWith("/hoy"),
    chispa: true,
  },
  {
    href: "/negocios",
    label: "Negocios",
    activa: (p) => p.startsWith("/negocios"),
  },
  {
    href: "/categorias",
    label: "Categorías",
    activa: (p) => p.startsWith("/categorias"),
  },
  {
    href: "/promociones",
    label: "Promociones",
    activa: (p) => p.startsWith("/promociones"),
  },
];

export function HeaderNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Secciones" className="flex items-center gap-0.5">
      {ENLACES.map((enlace) => {
        const esActiva = enlace.activa(pathname);
        return (
          <Link
            key={enlace.href}
            href={enlace.href}
            aria-current={esActiva ? "page" : undefined}
            className={cn(
              "relative flex items-center gap-1.5 rounded-full px-3 py-2 text-[0.92rem] font-bold whitespace-nowrap transition-colors",
              "after:absolute after:inset-x-3 after:bottom-0.5 after:h-[3px] after:origin-left after:rounded-full after:bg-marca-ambar after:transition-transform after:duration-300 after:ease-salida",
              esActiva
                ? "text-foreground after:scale-x-100"
                : "text-muted-foreground after:scale-x-0 hover:text-foreground",
              // No caben las cinco hasta 1280 px: «Promociones» está en
              // Inicio y en el pie, e «Inicio» es también el logo.
              enlace.href === "/promociones" && "max-xl:hidden",
              enlace.href === "/" && "max-lg:hidden",
            )}
          >
            {enlace.chispa && <Chispas className="size-4" />}
            {enlace.label}
          </Link>
        );
      })}
    </nav>
  );
}
