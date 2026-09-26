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

/**
 * El día de hoy en la ciudad, como instantes UTC.
 *
 * "Hoy" no es un rango de UTC: entre las 18:00 y las 24:00 hora de San Miguel
 * ya es el día siguiente en UTC. Calcularlo con `new Date()` a secas daría un
 * día distinto según la zona del servidor, y en producción el servidor está en
 * UTC — el mismo error que arregló el ADR 0014 para las horas que escribe un
 * negocio, aquí aplicado al concepto SOLO HOY.
 *
 * `end` es exclusivo: es la medianoche de mañana.
 */
export function cityDayRange(now = new Date()): { start: string; end: string } {
  // Llevar el instante a hora de la ciudad permite leer el día del calendario
  // con los getters UTC, que no dependen de la zona del proceso.
  const local = new Date(now.getTime() + OFFSET_MS);

  const year = local.getUTCFullYear();
  const month = local.getUTCMonth();
  const day = local.getUTCDate();

  return {
    start: new Date(Date.UTC(year, month, day) - OFFSET_MS).toISOString(),
    end: new Date(Date.UTC(year, month, day + 1) - OFFSET_MS).toISOString(),
  };
}

const timeFormatter = new Intl.DateTimeFormat("es-SV", {
  timeZone: siteConfig.city.timeZone,
  // `numeric` y no `2-digit`: «9:00 p. m.», no «09:00 p. m.».
  hour: "numeric",
  minute: "2-digit",
});

/** Solo la hora, para decir "hasta las 19:00" sin repetir la fecha de hoy. */
export function formatTime(value: string): string {
  return timeFormatter.format(new Date(value));
}

const longDayFormatter = new Intl.DateTimeFormat("es-SV", {
  timeZone: siteConfig.city.timeZone,
  weekday: "long",
  day: "numeric",
  month: "long",
});

/**
 * "martes, 15 de septiembre". Para encabezar la portada con el día de la
 * ciudad, que es de lo que habla la pantalla.
 */
export function formatLongDay(value?: string): string {
  return longDayFormatter.format(value ? new Date(value) : new Date());
}

/**
 * Cuándo pasó algo, dicho como lo diría una persona: "hoy", "ayer", "hace 3
 * días", y a partir de una semana la fecha. Los días son los de la ciudad:
 * algo publicado a las 23:00 de ayer en San Miguel es de ayer, aunque en UTC
 * ya fuera hoy.
 */
export function haceCuanto(value: string, now = new Date()): string {
  const hoy = new Date(cityDayRange(now).start).getTime();
  const instante = new Date(value).getTime();
  const DIA = 24 * 60 * 60 * 1000;

  if (instante >= hoy) return "hoy";
  if (instante >= hoy - DIA) return "ayer";

  const dias = Math.ceil((hoy - instante) / DIA);
  return dias < 7 ? `hace ${dias} días` : `el ${formatDate(value)}`;
}

const dayLabelFormatter = new Intl.DateTimeFormat("es-SV", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});

/**
 * "2026-09-15" -> "15 sept".
 *
 * Deliberadamente NO usa la zona de la ciudad, al revés que el resto de este
 * archivo. Un `date` de PostgreSQL ya es un día del calendario, no un
 * instante: pasarlo por `new Date()` lo convierte en medianoche UTC, y
 * formatearlo en hora de San Miguel lo retrasaría un día. Comprobado: el 15 se
 * mostraba como 14.
 */
export function formatDayLabel(dia: string): string {
  const [year, month, day] = dia.split("-").map(Number);
  return dayLabelFormatter.format(new Date(Date.UTC(year, month - 1, day)));
}
