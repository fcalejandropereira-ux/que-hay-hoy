import { siteConfig } from "@/config/site";
import type { Enums } from "@/types/database";

import type { BusinessHour, BusinessStatus } from "./types";

/**
 * Días de la semana con la convención de PostgreSQL (0 = domingo), la misma
 * que usa la columna `weekday` y que devuelve `extract(dow from ...)`.
 */
export const WEEKDAYS = [
  { value: 1, label: "Lunes", short: "Lun" },
  { value: 2, label: "Martes", short: "Mar" },
  { value: 3, label: "Miércoles", short: "Mié" },
  { value: 4, label: "Jueves", short: "Jue" },
  { value: 5, label: "Viernes", short: "Vie" },
  { value: 6, label: "Sábado", short: "Sáb" },
  { value: 0, label: "Domingo", short: "Dom" },
] as const;

export const BUSINESS_STATUS_LABEL: Record<BusinessStatus, string> = {
  pending: "En revisión",
  approved: "Publicado",
  rejected: "Rechazado",
  suspended: "Suspendido",
};

/** Deja solo los dígitos, para construir enlaces de teléfono y WhatsApp. */
export function phoneDigits(value: string): string {
  return value.replace(/\D/g, "");
}

/**
 * Enlace de WhatsApp. Los números salvadoreños son de 8 dígitos, así que si
 * llega uno sin código de país se le añade el 503.
 *
 * Con `mensaje`, el chat se abre con ese texto ya escrito (`mensajeAlNegocio`).
 */
export function whatsappUrl(value: string, mensaje?: string): string {
  const digits = phoneDigits(value);
  const international = digits.length === 8 ? `503${digits}` : digits;
  const base = `https://wa.me/${international}`;
  return mensaje ? `${base}?text=${encodeURIComponent(mensaje)}` : base;
}

/**
 * El primer mensaje de quien escribe a un negocio desde la web.
 *
 * Dice de dónde viene, y es a propósito: el negocio ve en su propio WhatsApp,
 * sin entrar al panel, cuántos clientes le llegan por aquí. Es la prueba que
 * más pesa a la hora de pagar Pro, y la única que no pide creerse nuestras
 * cifras. Quien escribe puede cambiarlo antes de enviarlo.
 *
 * Desde una publicación, la nombra: el negocio sabe enseguida qué le piden.
 */
export function mensajeAlNegocio(publicacion?: {
  type: Enums<"post_type">;
  title: string;
}): string {
  // «Vi en Qué hay hoy su promoción» se lee mal: el nombre necesita apoyo.
  const origen = `la web ${siteConfig.shortName}`;

  if (!publicacion) {
    return `Hola, los encontré en ${origen} y quería hacerles una consulta.`;
  }

  const titulo = `«${publicacion.title}»`;
  const que: Record<Enums<"post_type">, string> = {
    promotion: `su promoción ${titulo}. ¿Sigue disponible?`,
    product: `${titulo}. ¿Lo tienen disponible?`,
    event: `su evento ${titulo}. Quería más información.`,
    announcement: `${titulo}. Quería más información.`,
  };

  return `Hola, vi en ${origen} ${que[publicacion.type]}`;
}

export function telUrl(value: string): string {
  return `tel:+${phoneDigits(value).length === 8 ? "503" : ""}${phoneDigits(value)}`;
}

/** Enlace a Google Maps: por coordenadas si las hay, si no por dirección. */
export function mapsUrl(
  latitude: number | null,
  longitude: number | null,
  address: string,
): string {
  const query =
    latitude !== null && longitude !== null
      ? `${latitude},${longitude}`
      : address;

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** Acepta `@usuario`, `usuario` o la URL completa y devuelve solo el usuario. */
export function normalizeHandle(value: string): string {
  return value
    .trim()
    .replace(/^https?:\/\/(www\.)?(instagram|facebook)\.com\//i, "")
    .replace(/^@/, "")
    .replace(/\/+$/, "");
}

export function instagramUrl(handle: string): string {
  return `https://instagram.com/${normalizeHandle(handle)}`;
}

export function facebookUrl(handle: string): string {
  return `https://facebook.com/${normalizeHandle(handle)}`;
}

/** "09:00:00" se muestra como "9:00 a. m.". */
export function formatTime(value: string): string {
  const [rawHour, minutes] = value.split(":");
  const hour = Number(rawHour);
  const suffix = hour < 12 ? "a. m." : "p. m.";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;

  return `${hour12}:${minutes} ${suffix}`;
}

/**
 * Agrupa los tramos por día. Un negocio puede tener dos tramos en un mismo día
 * (por ejemplo, si cierra al mediodía), así que cada día es una lista.
 */
export function groupHoursByWeekday(
  hours: BusinessHour[],
): Map<number, BusinessHour[]> {
  const grouped = new Map<number, BusinessHour[]>();

  for (const hour of hours) {
    const day = grouped.get(hour.weekday) ?? [];
    day.push(hour);
    grouped.set(hour.weekday, day);
  }

  for (const day of grouped.values()) {
    day.sort((a, b) => a.opens_at.localeCompare(b.opens_at));
  }

  return grouped;
}
