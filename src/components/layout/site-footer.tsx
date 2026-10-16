import Link from "next/link";

import { ArrowUpRightIcon, MessageCircleIcon } from "lucide-react";

import { Chispas, Logo } from "@/components/brand/logo";
import { siteConfig } from "@/config/site";

/**
 * Pie del sitio: una sección de noche (`dark`) que cierra cada pantalla con
 * la tinta del logo, con las esquinas de arriba redondas, como una hoja que
 * asoma desde abajo.
 *
 * Tres caminos —mirar la ciudad, publicar un negocio y hablar con la
 * plataforma— porque un pie que solo repite el nombre desaprovecha el único
 * sitio donde la gente mira cuando ya no encontró lo que buscaba. En el
 * móvil va más corto: la navegación ya está en la barra de abajo.
 */
const DESCUBRE = [
  { href: "/hoy", label: "Solo hoy" },
  { href: "/negocios", label: "Negocios" },
  { href: "/categorias", label: "Categorías" },
  { href: "/promociones", label: "Promociones" },
  { href: "/buscar", label: "Buscar" },
];

const NEGOCIOS = [
  { href: "/para-negocios", label: "Planes y precios" },
  { href: "/mi-negocio/nuevo", label: "Registrar mi negocio" },
  { href: "/mi-negocio", label: "Mis negocios" },
];

export function SiteFooter() {
  const whatsapp = siteConfig.contact.whatsapp;

  return (
    <footer
      data-no-imprimir
      className="dark marca-grano mt-16 overflow-hidden rounded-t-[2rem] bg-background text-foreground sm:mt-24 md:rounded-none"
    >
      <div className="mx-auto w-full max-w-6xl px-5 pt-10 pb-8 sm:px-6 md:pt-14">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr_1.1fr]">
          <div className="max-w-sm">
            <Logo size="sm" className="h-12 w-auto" />
            <p className="mt-5 font-display text-[1.65rem] leading-[1.05] font-black text-balance">
              Lo que hay hoy en {siteConfig.city.name},{" "}
              <span className="text-marca-ambar">antes de que se acabe.</span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 md:contents">
            <FooterNav titulo="Descubre" enlaces={DESCUBRE} />
            <FooterNav titulo="Para negocios" enlaces={NEGOCIOS} />
          </div>

          <div>
            <h2 className="sello text-muted-foreground">Hablemos</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              ¿Dudas, ideas o quieres el plan Pro para tu negocio?
            </p>
            {whatsapp && (
              <a
                href={`https://wa.me/${whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="pulsable mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-extrabold text-primary-foreground"
              >
                <MessageCircleIcon className="size-4" aria-hidden />
                Escríbenos por WhatsApp
              </a>
            )}
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border pt-6 text-xs text-muted-foreground">
          <p className="flex items-center gap-1.5">
            <Chispas className="size-3.5" />© {new Date().getFullYear()}{" "}
            {siteConfig.name} · Hecho en {siteConfig.city.name},{" "}
            {siteConfig.city.country}
          </p>
          <nav aria-label="Textos legales" className="flex gap-5">
            <Link
              href="/privacidad"
              className="transition-colors hover:text-marca-ambar"
            >
              Privacidad
            </Link>
            <Link
              href="/terminos"
              className="transition-colors hover:text-marca-ambar"
            >
              Términos
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}

function FooterNav({
  titulo,
  enlaces,
}: {
  titulo: string;
  enlaces: { href: string; label: string }[];
}) {
  return (
    <nav aria-label={titulo}>
      <h2 className="sello text-muted-foreground">{titulo}</h2>
      <ul className="mt-3 grid gap-2.5 text-[0.95rem] font-semibold">
        {enlaces.map((enlace) => (
          <li key={enlace.href}>
            <Link
              href={enlace.href}
              className="group inline-flex items-center gap-1 text-foreground/85 transition-colors hover:text-marca-ambar"
            >
              {enlace.label}
              <ArrowUpRightIcon
                className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100"
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
