// Lucide retiró los iconos de marca (Instagram, Facebook) por motivos de
// marca registrada. Se usan iconos genéricos: el texto del botón ya dice a
// dónde lleva, y así no dependemos de logos de terceros.
import {
  AtSignIcon,
  GlobeIcon,
  MapPinIcon,
  MessageCircleIcon,
  PhoneIcon,
  ThumbsUpIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import type { ContactMethod } from "@/features/analytics/types";

import type { BusinessWithCategory } from "../types";
import {
  facebookUrl,
  instagramUrl,
  mapsUrl,
  telUrl,
  whatsappUrl,
} from "../utils";
import { ContactLink } from "./contact-link";

/**
 * Acciones de contacto del perfil público.
 *
 * Cada pulsación se registra como un `contact_click` desde la Fase 6. Es la
 * señal de mayor intención comercial que puede dar esta plataforma: no mide
 * curiosidad, mide que alguien decidió ir.
 *
 * La clave de cada acción es a la vez el valor del enum `contact_method` de la
 * base de datos, así que no hay diccionario que mantener entre las dos.
 */
type Accion = {
  key: ContactMethod;
  href: string;
  label: string;
  icon: typeof MessageCircleIcon;
  external: boolean;
};

export function BusinessContact({
  business,
}: {
  business: BusinessWithCategory;
}) {
  const acciones: Accion[] = [];

  if (business.whatsapp) {
    acciones.push({
      key: "whatsapp",
      href: whatsappUrl(business.whatsapp),
      label: "WhatsApp",
      icon: MessageCircleIcon,
      external: true,
    });
  }

  if (business.phone) {
    acciones.push({
      key: "phone",
      href: telUrl(business.phone),
      label: "Llamar",
      icon: PhoneIcon,
      external: false,
    });
  }

  acciones.push({
    key: "directions",
    href: mapsUrl(business.latitude, business.longitude, business.address),
    label: "Cómo llegar",
    icon: MapPinIcon,
    external: true,
  });

  if (business.website) {
    acciones.push({
      key: "website",
      href: business.website,
      label: "Sitio web",
      icon: GlobeIcon,
      external: true,
    });
  }

  if (business.instagram) {
    acciones.push({
      key: "instagram",
      href: instagramUrl(business.instagram),
      label: "Instagram",
      icon: AtSignIcon,
      external: true,
    });
  }

  if (business.facebook) {
    acciones.push({
      key: "facebook",
      href: facebookUrl(business.facebook),
      label: "Facebook",
      icon: ThumbsUpIcon,
      external: true,
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      {acciones.map((accion) => {
        const Icon = accion.icon;

        return (
          <Button
            key={accion.key}
            asChild
            variant={accion.key === "whatsapp" ? "default" : "outline"}
            size="sm"
          >
            <ContactLink
              businessId={business.id}
              method={accion.key}
              href={accion.href}
              {...(accion.external
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
            >
              <Icon aria-hidden />
              {accion.label}
            </ContactLink>
          </Button>
        );
      })}
    </div>
  );
}
