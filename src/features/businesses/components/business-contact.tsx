// Lucide retiró los iconos de marca (Instagram, Facebook) por motivos de
// marca registrada. Se usan iconos genéricos: el texto ya dice a dónde lleva,
// y así no dependemos de logos de terceros.
import {
  ArrowUpRightIcon,
  AtSignIcon,
  GlobeIcon,
  MapPinIcon,
  MessageCircleIcon,
  PhoneIcon,
  ThumbsUpIcon,
} from "lucide-react";
import { cn } from "cn";

import { ShareButton } from "@/components/share/share-button";
import { buttonVariants } from "@/components/ui/button";
import type { ContactMethod } from "@/features/analytics/types";

import type { BusinessWithCategory } from "../types";
import {
  facebookUrl,
  instagramUrl,
  mapsUrl,
  mensajeAlNegocio,
  telUrl,
  whatsappUrl,
} from "../utils";
import { ContactLink } from "./contact-link";

/**
 * Las formas de contactar con un negocio, en tres presentaciones:
 *
 * · `BusinessActions`: los botones grandes bajo el nombre, en pantallas
 *   anchas.
 * · `BusinessContactBar`: la barra fija de abajo en el móvil. Es donde está
 *   el pulgar, y escribir por WhatsApp tiene que estar a un toque desde
 *   cualquier punto del perfil, no al final de un scroll.
 * · `BusinessLinks`: web y redes, que no son para contactar ya sino para
 *   conocer al negocio.
 *
 * Cada pulsación se registra como un `contact_click` (Fase 6). Es la señal de
 * mayor intención comercial que puede dar esta plataforma: no mide
 * curiosidad, mide que alguien decidió ir. La clave de cada acción es a la
 * vez el valor del enum `contact_method`, así que no hay diccionario que
 * mantener entre las dos.
 */
type Accion = {
  key: ContactMethod;
  href: string;
  label: string;
  corta: string;
  icon: typeof MessageCircleIcon;
  external: boolean;
};

function accionesPrincipales(business: BusinessWithCategory): Accion[] {
  const acciones: Accion[] = [];

  if (business.whatsapp) {
    acciones.push({
      key: "whatsapp",
      href: whatsappUrl(business.whatsapp, mensajeAlNegocio()),
      label: "Escribir por WhatsApp",
      corta: "WhatsApp",
      icon: MessageCircleIcon,
      external: true,
    });
  }

  if (business.phone) {
    acciones.push({
      key: "phone",
      href: telUrl(business.phone),
      label: "Llamar",
      corta: "Llamar",
      icon: PhoneIcon,
      external: false,
    });
  }

  acciones.push({
    key: "directions",
    href: mapsUrl(business.latitude, business.longitude, business.address),
    label: "Cómo llegar",
    corta: "Llegar",
    icon: MapPinIcon,
    external: true,
  });

  return acciones;
}

const externo = { target: "_blank", rel: "noopener noreferrer" } as const;

function textoCompartir(business: BusinessWithCategory) {
  return `${business.name} en ¿Qué hay hoy?`;
}

export function BusinessActions({
  business,
  className,
}: {
  business: BusinessWithCategory;
  className?: string;
}) {
  const acciones = accionesPrincipales(business);

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {acciones.map((accion, i) => {
        const Icon = accion.icon;
        return (
          <ContactLink
            key={accion.key}
            businessId={business.id}
            method={accion.key}
            href={accion.href}
            {...(accion.external ? externo : {})}
            className={cn(
              "pulsable inline-flex h-12 items-center gap-2 rounded-full px-5 font-extrabold transition-colors",
              i === 0
                ? "bg-primary text-primary-foreground hover:bg-primary/85"
                : "bg-card text-card-foreground ring-1 ring-border ring-inset hover:ring-foreground/30",
            )}
          >
            <Icon className="size-5" aria-hidden />
            {accion.label}
          </ContactLink>
        );
      })}
      <ShareButton
        path={`/negocios/${business.slug}`}
        titulo={business.name}
        texto={textoCompartir(business)}
        size="lg"
        className="rounded-full"
      />
    </div>
  );
}

/**
 * La barra de abajo del perfil en el móvil: la misma pieza de tinta que
 * flota en las demás pantallas, pero con lo que se viene a hacer aquí. La
 * primera acción —WhatsApp si lo tiene— es la pastilla ámbar y ocupa lo que
 * sobra; las otras son botones redondos. Compartir está arriba, en la
 * cabecera del perfil.
 */
export function BusinessContactBar({
  business,
}: {
  business: BusinessWithCategory;
}) {
  const [principal, ...resto] = accionesPrincipales(business);

  return (
    <div
      data-barra-acciones
      data-no-imprimir
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 md:hidden"
    >
      <div className="dark mx-auto flex max-w-md items-center gap-2 rounded-[1.75rem] bg-background p-2 text-foreground shadow-flotante">
        {principal && (
          <ContactLink
            businessId={business.id}
            method={principal.key}
            href={principal.href}
            {...(principal.external ? externo : {})}
            className="pulsable flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-[1.35rem] bg-primary px-4 font-extrabold text-primary-foreground"
          >
            <principal.icon className="size-5 shrink-0" aria-hidden />
            <span className="truncate">{principal.label}</span>
          </ContactLink>
        )}
        {resto.map((accion) => {
          const Icon = accion.icon;
          return (
            <ContactLink
              key={accion.key}
              businessId={business.id}
              method={accion.key}
              href={accion.href}
              {...(accion.external ? externo : {})}
              aria-label={accion.label}
              title={accion.label}
              className="pulsable flex size-12 shrink-0 flex-col items-center justify-center rounded-[1.35rem] bg-card text-card-foreground"
            >
              <Icon className="size-5" aria-hidden />
            </ContactLink>
          );
        })}
      </div>
    </div>
  );
}

export function BusinessLinks({
  business,
}: {
  business: BusinessWithCategory;
}) {
  const enlaces: Omit<Accion, "corta">[] = [];

  // El formulario ya exige `https://`, pero la columna la puede escribir el
  // negocio directamente contra la API: aquí solo sale un enlace web de
  // verdad, nunca un `javascript:` ni un `data:`.
  if (business.website && /^https?:\/\//i.test(business.website)) {
    enlaces.push({
      key: "website",
      href: business.website,
      label: "Sitio web",
      icon: GlobeIcon,
      external: true,
    });
  }
  if (business.instagram) {
    enlaces.push({
      key: "instagram",
      href: instagramUrl(business.instagram),
      label: "Instagram",
      icon: AtSignIcon,
      external: true,
    });
  }
  if (business.facebook) {
    enlaces.push({
      key: "facebook",
      href: facebookUrl(business.facebook),
      label: "Facebook",
      icon: ThumbsUpIcon,
      external: true,
    });
  }

  if (enlaces.length === 0) return null;

  return (
    <ul className="grid gap-1">
      {enlaces.map((enlace) => {
        const Icon = enlace.icon;
        return (
          <li key={enlace.key}>
            <ContactLink
              businessId={business.id}
              method={enlace.key}
              href={enlace.href}
              {...externo}
              className="group flex items-center gap-3 rounded-xl px-2 py-2 text-sm font-semibold transition-colors hover:bg-muted"
            >
              <span className="flex size-9 items-center justify-center rounded-full bg-accent">
                <Icon className="size-4 text-marca-brasa" aria-hidden />
              </span>
              {enlace.label}
              <ArrowUpRightIcon
                className="ml-auto size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden
              />
            </ContactLink>
          </li>
        );
      })}
    </ul>
  );
}

/** «Cómo llegar» suelto, para la tarjeta de dirección. */
export function DirectionsLink({
  business,
  className,
}: {
  business: BusinessWithCategory;
  className?: string;
}) {
  return (
    <ContactLink
      businessId={business.id}
      method="directions"
      href={mapsUrl(business.latitude, business.longitude, business.address)}
      {...externo}
      className={cn(buttonVariants({ variant: "tinta" }), "w-full", className)}
    >
      <MapPinIcon aria-hidden />
      Cómo llegar
    </ContactLink>
  );
}
