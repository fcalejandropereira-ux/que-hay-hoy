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

import type { BusinessWithCategory } from "../types";
import {
  facebookUrl,
  instagramUrl,
  mapsUrl,
  telUrl,
  whatsappUrl,
} from "../utils";

/**
 * Acciones de contacto del perfil público.
 *
 * En la Fase 6 cada una de estas pulsaciones será un evento de analítica
 * (whatsapp_click, phone_click, directions_click): son las señales de mayor
 * intención comercial. Por ahora son enlaces normales.
 */
export function BusinessContact({
  business,
}: {
  business: BusinessWithCategory;
}) {
  const acciones = [
    business.whatsapp && {
      key: "whatsapp",
      href: whatsappUrl(business.whatsapp),
      label: "WhatsApp",
      icon: MessageCircleIcon,
      external: true,
    },
    business.phone && {
      key: "phone",
      href: telUrl(business.phone),
      label: "Llamar",
      icon: PhoneIcon,
      external: false,
    },
    {
      key: "directions",
      href: mapsUrl(business.latitude, business.longitude, business.address),
      label: "Cómo llegar",
      icon: MapPinIcon,
      external: true,
    },
    business.website && {
      key: "website",
      href: business.website,
      label: "Sitio web",
      icon: GlobeIcon,
      external: true,
    },
    business.instagram && {
      key: "instagram",
      href: instagramUrl(business.instagram),
      label: "Instagram",
      icon: AtSignIcon,
      external: true,
    },
    business.facebook && {
      key: "facebook",
      href: facebookUrl(business.facebook),
      label: "Facebook",
      icon: ThumbsUpIcon,
      external: true,
    },
  ].filter((accion) => accion !== null && accion !== "");

  return (
    <div className="flex flex-wrap gap-2">
      {acciones.map((accion) => {
        if (typeof accion !== "object") return null;
        const Icon = accion.icon;

        return (
          <Button
            key={accion.key}
            asChild
            variant={accion.key === "whatsapp" ? "default" : "outline"}
            size="sm"
          >
            <a
              href={accion.href}
              {...(accion.external
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
            >
              <Icon aria-hidden />
              {accion.label}
            </a>
          </Button>
        );
      })}
    </div>
  );
}
