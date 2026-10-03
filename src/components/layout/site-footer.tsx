import Link from "next/link";

import { ArrowUpRightIcon, MessageCircleIcon } from "lucide-react";

import { Chispas, Logo } from "@/components/brand/logo";
import { siteConfig } from "@/config/site";

/**
 * Pie del sitio: una sección de noche (`dark`), para cerrar cada pantalla con
 * la tinta del logo.
 *
 * Tres columnas con los caminos que quedan —mirar la ciudad, publicar un
 * negocio y hablar con la plataforma— porque un pie que solo repite el nombre
 * desaprovecha el único sitio donde la gente mira cuando ya no encontró lo
 * que buscaba.
 */
const DESCUBRE = [
  { href: "/", label: "Inicio" },
  { href: "/hoy", label: "Solo hoy" },
  { href: "/negocios", label: "Negocios" },
  { href: "/categorias", label: "Categorías" },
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
      className="dark marca-grano mt-20 overflow-hidden bg-background text-foreground"
    >
      <div className="mx-auto w-full max-w-6xl px-4 pt-14 pb-10 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="max-w-sm">
            <Logo size="md" />
            <p className="mt-5 font-display text-2xl leading-tight font-black text-balance">
              Lo que hay hoy en {siteConfig.city.name},{" "}
              <span className="text-marca-ambar">antes de que se acabe.</span>
            </p>
          </div>

          <FooterNav titulo="Descubre" enlaces={DESCUBRE} />
          <FooterNav titulo="Para negocios" enlaces={NEGOCIOS} />

          <div>
            <h2 className="sello text-muted-foreground">Hablemos</h2>
            <p className="mt-4 text-sm text-pretty text-muted-foreground">
              ¿Dudas, ideas o quieres el plan Pro para tu negocio?
            </p>
            {whatsapp && (
              <a
                href={`https://wa.me/${whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/85"
              >
                <MessageCircleIcon className="size-4" aria-hidden />
                Escríbenos por WhatsApp
              </a>
            )}
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground">
          <p>
            © {new Date().getFullYear()} {siteConfig.name} ·{" "}
            {siteConfig.city.name}, {siteConfig.city.country}
          </p>
          <nav aria-label="Textos legales" className="flex gap-4">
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
          <p className="flex items-center gap-1.5">
            <Chispas className="size-3.5" />
            Hecho en {siteConfig.city.name}.
          </p>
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
      <ul className="mt-4 grid gap-2.5 text-sm">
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
