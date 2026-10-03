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
 * Aquí «Negocios» y «Categorías» son dos enlaces y cada uno se marca solo en
 * lo suyo. En la barra del móvil, que tiene cinco huecos, las categorías
 * cuentan como parte de «Negocios».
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
];

export function HeaderNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Secciones" className="hidden items-center gap-1 md:flex">
      {ENLACES.map((enlace) => {
        const esActiva = enlace.activa(pathname);
        return (
          <Link
            key={enlace.href}
            href={enlace.href}
            aria-current={esActiva ? "page" : undefined}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors",
              esActiva
                ? "bg-accent text-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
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
