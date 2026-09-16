import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { siteConfig } from "@/config/site";

/**
 * Pie del sitio.
 *
 * Cierra con la marca completa y con los cuatro caminos que quedan: las tres
 * formas de mirar la ciudad y la puerta para los negocios. Un pie que solo
 * repite el nombre desaprovecha el único sitio donde la gente mira cuando ya
 * no encontró lo que buscaba.
 */
const ENLACES = [
  { href: "/hoy", label: "Solo hoy" },
  { href: "/negocios", label: "Negocios" },
  { href: "/categorias", label: "Categorías" },
  { href: "/buscar", label: "Buscar" },
];

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border bg-secondary/60">
      <div className="mx-auto w-full max-w-5xl px-6 py-12">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-xs">
            <Logo size="md" />
            <p className="mt-4 text-sm text-pretty text-muted-foreground">
              {siteConfig.tagline} Lo que los negocios de la ciudad están
              ofreciendo ahora mismo.
            </p>
          </div>

          <nav
            aria-label="Pie de página"
            className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm sm:grid-cols-1"
          >
            {ENLACES.map((enlace) => (
              <Link
                key={enlace.href}
                href={enlace.href}
                className="text-muted-foreground hover:text-foreground"
              >
                {enlace.label}
              </Link>
            ))}
            <Link
              href="/mi-negocio"
              className="font-medium text-foreground hover:text-marca-brasa"
            >
              ¿Tienes un negocio?
            </Link>
          </nav>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-6 text-xs text-muted-foreground">
          <p>
            {siteConfig.name} · {siteConfig.city.name},{" "}
            {siteConfig.city.country}
          </p>
          <p>Hecho en {siteConfig.city.name}.</p>
        </div>
      </div>
    </footer>
  );
}
