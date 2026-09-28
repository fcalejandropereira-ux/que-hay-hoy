import { siteConfig } from "@/config/site";
import { addDays, cityDate, isoToLocalInput } from "@/lib/datetime";

import { ocurrenciaDelDia, type Horario, type Ocurrencia } from "./agenda";

/**
 * Una publicación como evento de calendario (iCalendar, RFC 5545).
 *
 * Es el aviso que la web no puede dar cuando no se está mirando: quien añade
 * «Karaoke, sábado a las 8» a su calendario recibe la alerta del teléfono una
 * hora antes, aunque no vuelva a abrir la página. Sin notificaciones propias,
 * sin cuentas y sin guardar nada: un archivo que entiende cualquier
 * calendario.
 *
 * Lo de cada semana se exporta como una serie (`RRULE`), no como la próxima
 * vez: el 2x1 de los martes queda en el calendario todos los martes.
 *
 * La hora va en la zona de la ciudad (`TZID`) con su definición incluida, que
 * es lo que exige el estándar. El Salvador no cambia de hora, así que la
 * definición es una sola línea de desfase.
 */

type Publicacion = Horario & {
  id: string;
  title: string;
  body: string | null;
  business: { name: string; address: string; slug: string };
};

const ZONA = siteConfig.city.timeZone;
const DIAS_ICAL = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

/** Null si no tiene cuándo (varios días) o si ya no le queda ninguna vez. */
export function archivoDeCalendario(
  post: Publicacion,
  origen: string,
  now: Date = new Date(),
): string | null {
  const primera = primeraOcurrencia(post, now);
  if (!primera) return null;

  const url = `${origen}/negocios/${post.business.slug}#p-${post.id}`;
  const conHora =
    post.time_start !== null && post.duration_minutes !== null
      ? post.duration_minutes
      : null;

  const lineas = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${siteConfig.shortName}//${new URL(origen).host}//ES`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VTIMEZONE",
    `TZID:${ZONA}`,
    "BEGIN:STANDARD",
    "DTSTART:19700101T000000",
    `TZOFFSETFROM:${desfase()}`,
    `TZOFFSETTO:${desfase()}`,
    "TZNAME:CST",
    "END:STANDARD",
    "END:VTIMEZONE",
    "BEGIN:VEVENT",
    `UID:${post.id}@${new URL(origen).host}`,
    `DTSTAMP:${utc(now.toISOString())}`,
    ...(conHora === null
      ? [
          `DTSTART;VALUE=DATE:${compacto(primera.dia)}`,
          `DTEND;VALUE=DATE:${compacto(addDays(primera.dia, 1))}`,
        ]
      : [
          `DTSTART;TZID=${ZONA}:${local(primera.inicio)}`,
          `DTEND;TZID=${ZONA}:${local(
            new Date(
              Date.parse(primera.inicio) + conHora * 60_000,
            ).toISOString(),
          )}`,
        ]),
    ...(post.schedule === "weekly" && post.weekdays
      ? [serie(post.weekdays, post.ends_at, conHora === null)]
      : []),
    texto("SUMMARY", `${post.title} · ${post.business.name}`),
    texto("LOCATION", `${post.business.name}, ${post.business.address}`),
    texto("DESCRIPTION", [post.body, url].filter(Boolean).join("\n\n")),
    `URL:${url}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    texto("DESCRIPTION", post.title),
    // Con hora, una hora antes, como el aviso de «Solo hoy». Todo el día, a
    // las ocho de la mañana de ese día.
    conHora === null ? "TRIGGER:PT8H" : "TRIGGER:-PT1H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lineas.map(plegar).join("\r\n") + "\r\n";
}

/**
 * La próxima vez que ocurre, contando la que está en marcha. Para una
 * semanal, el primer día de los próximos siete que toque; el `DTSTART` de
 * una serie tiene que ser una de sus fechas.
 */
function primeraOcurrencia(post: Publicacion, now: Date): Ocurrencia | null {
  if (post.schedule === "day") {
    const ocurrencia = post.occurs_on
      ? ocurrenciaDelDia(post, post.occurs_on)
      : null;
    return ocurrencia && Date.parse(ocurrencia.fin) > now.getTime()
      ? ocurrencia
      : null;
  }

  if (post.schedule === "weekly") {
    const hoy = cityDate(now);
    for (let i = -1; i <= 7; i++) {
      const ocurrencia = ocurrenciaDelDia(post, addDays(hoy, i));
      if (ocurrencia && Date.parse(ocurrencia.fin) > now.getTime()) {
        return ocurrencia;
      }
    }
  }

  return null;
}

/**
 * `RRULE` de una semanal, hasta el último momento en que se ve. El estándar
 * pide que `UNTIL` sea del mismo tipo que `DTSTART`: un día a secas si el
 * evento es de todo el día, un instante en UTC si tiene hora.
 */
function serie(
  weekdays: number[],
  endsAt: string | null,
  todoElDia: boolean,
): string {
  const dias = weekdays.map((d) => DIAS_ICAL[d]).join(",");
  if (!endsAt) return `RRULE:FREQ=WEEKLY;BYDAY=${dias}`;

  const ultimo = new Date(Date.parse(endsAt) - 1000);
  const hasta = todoElDia
    ? compacto(cityDate(ultimo))
    : utc(ultimo.toISOString());
  return `RRULE:FREQ=WEEKLY;BYDAY=${dias};UNTIL=${hasta}`;
}

/** "-0600", del desfase fijo de la ciudad. */
function desfase(): string {
  const minutos = siteConfig.city.utcOffsetMinutes;
  const signo = minutos < 0 ? "-" : "+";
  const abs = Math.abs(minutos);
  return `${signo}${String(Math.floor(abs / 60)).padStart(2, "0")}${String(abs % 60).padStart(2, "0")}`;
}

/** "2026-10-03" -> "20261003". */
function compacto(dia: string): string {
  return dia.replaceAll("-", "");
}

/** Instante -> hora de la ciudad sin zona: "20261003T180000". */
function local(iso: string): string {
  const [dia, hora] = isoToLocalInput(iso).split("T");
  return `${compacto(dia)}T${hora.replace(":", "")}00`;
}

/** Instante -> "20261004T000000Z". */
function utc(iso: string): string {
  return `${iso.slice(0, 19).replace(/[-:]/g, "")}Z`;
}

/** Una propiedad de texto, con el escapado del estándar. */
function texto(nombre: string, valor: string): string {
  const escapado = valor
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
  return `${nombre}:${escapado}`;
}

/**
 * Las líneas de más de 75 octetos se parten, y la continuación empieza con
 * un espacio. Octetos, no caracteres: una tilde son dos, y partirla por la
 * mitad rompería el texto en el calendario.
 */
function plegar(linea: string): string {
  const codificador = new TextEncoder();
  const partes: string[] = [];
  let actual = "";
  let octetos = 0;
  let limite = 75;

  for (const caracter of linea) {
    const tamano = codificador.encode(caracter).length;
    if (octetos + tamano > limite) {
      partes.push(actual);
      actual = "";
      octetos = 0;
      // La continuación lleva un espacio delante, que también cuenta.
      limite = 74;
    }
    actual += caracter;
    octetos += tamano;
  }
  partes.push(actual);

  return partes.join("\r\n ");
}
