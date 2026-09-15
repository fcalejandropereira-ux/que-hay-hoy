import { siteConfig } from "@/config/site";

/**
 * Conversión entre la hora que escribe un negocio y el instante que guarda la
 * base de datos.
 *
 * Un `<input type="datetime-local">` devuelve una hora de pared sin zona
 * ("2026-09-15T10:00"). Interpretarla con `new Date()` la resolvería en la
 * zona del servidor, que en producción es UTC: un negocio de San Miguel que
 * escribe las 10:00 vería su publicación activarse a las 04:00.
 *
 * Se interpreta siempre en la zona de la ciudad. Es lo correcto para este
 * producto: quien publica y quien lee están en el mismo sitio.
 */

const OFFSET_MS = siteConfig.city.utcOffsetMinutes * 60 * 1000;

/** "2026-09-15T10:00" en hora local de la ciudad -> instante ISO en UTC. */
export function localInputToIso(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;

  const [, year, month, day, hour, minute] = match.map(Number);
  const asUtc = Date.UTC(year, month - 1, day, hour, minute);

  // hora local = UTC + desfase, por lo tanto UTC = hora local - desfase.
  return new Date(asUtc - OFFSET_MS).toISOString();
}

/** Instante ISO -> "2026-09-15T10:00" para rellenar el input. */
export function isoToLocalInput(value: string | null): string {
  if (!value) return "";

  const local = new Date(new Date(value).getTime() + OFFSET_MS);
  return local.toISOString().slice(0, 16);
}

const formatter = new Intl.DateTimeFormat("es-SV", {
  timeZone: siteConfig.city.timeZone,
  dateStyle: "medium",
  timeStyle: "short",
});

const dateOnlyFormatter = new Intl.DateTimeFormat("es-SV", {
  timeZone: siteConfig.city.timeZone,
  dateStyle: "medium",
});

/** Fecha y hora para mostrar, siempre en hora de la ciudad. */
export function formatDateTime(value: string): string {
  return formatter.format(new Date(value));
}

export function formatDate(value: string): string {
  return dateOnlyFormatter.format(new Date(value));
}
