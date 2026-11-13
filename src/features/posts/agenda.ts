import {
  addDays,
  cityDate,
  cityWallToIso,
  formatWeekdayDay,
  isoToLocalInput,
  weekdayOf,
} from "@/lib/datetime";

import type { Post } from "./types";
import { duracionTexto } from "./utils";

/**
 * La agenda: cuándo ocurre de verdad una publicación.
 *
 * `starts_at` y `ends_at` dicen cuándo se **ve**; esto dice cuándo **pasa**.
 * Una publicación puede verse desde el lunes y ocurrir el sábado a las seis, o
 * verse siempre y ocurrir cada martes. «Solo hoy» es lo que ocurre hoy
 * (ADR 0030), y esa pregunta se responde aquí y solo aquí: la consulta de la
 * portada, la de «Solo hoy», el aviso en vivo de cada tarjeta y el archivo de
 * calendario llaman a las mismas funciones.
 *
 * Todo es puro: se ejecuta en el servidor, que pinta la primera versión, y en
 * el navegador, que la mantiene al día sin recargar.
 */

/** Lo que hace falta de una publicación para saber cuándo ocurre. */
export type Horario = Pick<
  Post,
  | "schedule"
  | "occurs_on"
  | "weekdays"
  | "time_start"
  | "duration_minutes"
  | "starts_at"
  | "ends_at"
>;

/** Una vez concreta en que ocurre algo. */
export type Ocurrencia = {
  /** El día del calendario de la ciudad en que empieza. */
  dia: string;
  /** Instantes ISO. `fin` es exclusivo. */
  inicio: string;
  fin: string;
  todoElDia: boolean;
};

/** En qué punto está una ocurrencia respecto a ahora. */
export type Momento =
  | { estado: "mas-tarde"; faltan: number }
  | { estado: "pronto"; faltan: number }
  | { estado: "ahora"; quedan: number }
  | { estado: "todo-el-dia"; quedan: number }
  | { estado: "termino" };

/**
 * A partir de aquí, «empieza pronto». Una hora es lo que pidió el dueño —«si
 * el evento es a las seis y lo miras a las cinco, que te lo diga»— y da tiempo
 * a llegar, igual que el «cierra pronto» de los horarios.
 */
export const AVISO_PRONTO_MIN = 60;

/**
 * La ocurrencia de un día concreto, o null si ese día no toca.
 *
 * Una publicación de un día ocurre en `occurs_on`; una semanal, cada día de
 * la semana que esté en `weekdays`. Sin hora, ocupa el día entero de la
 * ciudad; con hora, de la hora a la hora más su duración, aunque cruce la
 * medianoche.
 *
 * Lo que se ve manda sobre lo que ocurre: una semanal con fecha «hasta» no
 * ocurre después de esa fecha, ni antes de publicarse.
 */
export function ocurrenciaDelDia(
  post: Horario,
  dia: string,
): Ocurrencia | null {
  if (post.schedule === "day") {
    if (post.occurs_on !== dia) return null;
  } else if (post.schedule === "weekly") {
    if (!post.weekdays?.includes(weekdayOf(dia))) return null;
  } else {
    return null;
  }

  const hora = horaYDuracion(post);
  const inicio = cityWallToIso(dia, hora ? hora.desde : "00:00");
  const medianoche = cityWallToIso(addDays(dia, 1), "00:00");
  if (!inicio || !medianoche) return null;

  const finPropio = hora
    ? Date.parse(inicio) + hora.dura * 60_000
    : Date.parse(medianoche);

  const fin = post.ends_at
    ? Math.min(finPropio, Date.parse(post.ends_at))
    : finPropio;

  if (fin <= Date.parse(inicio) || fin <= Date.parse(post.starts_at)) {
    return null;
  }

  return {
    dia,
    inicio,
    fin: new Date(fin).toISOString(),
    todoElDia: hora === null,
  };
}

/** La hora y la duración, que van siempre juntas (lo exige la tabla). */
function horaYDuracion(
  post: Pick<Horario, "time_start" | "duration_minutes">,
): { desde: string; dura: number } | null {
  return post.time_start !== null && post.duration_minutes !== null
    ? { desde: post.time_start, dura: post.duration_minutes }
    : null;
}

/**
 * Lo que ocurre hoy y todavía no ha terminado.
 *
 * «Hoy» incluye lo que empezó anoche y sigue en marcha: a las 00:30 del
 * sábado, la noche del viernes de 21:00 a 02:00 todavía está pasando, y es lo
 * primero que hay que enseñar.
 */
export function ocurrenciaDeHoy(
  post: Horario,
  now: Date = new Date(),
): Ocurrencia | null {
  const hoy = cityDate(now);

  for (const dia of [addDays(hoy, -1), hoy]) {
    const ocurrencia = ocurrenciaDelDia(post, dia);
    if (ocurrencia && Date.parse(ocurrencia.fin) > now.getTime()) {
      return ocurrencia;
    }
  }

  return null;
}

/**
 * La próxima vez que ocurre: la de hoy si todavía no ha terminado y, si no,
 * la del día que toque —el de la fecha, o el siguiente día de la semana
 * marcado—. Null para lo que dura varios días (no «ocurre») y para lo que ya
 * pasó.
 *
 * Es lo que necesita quien habla de la publicación fuera de «Solo hoy»: la
 * ficha de un evento para los buscadores tiene que decir cuándo es aunque
 * falten tres días.
 */
export function proximaOcurrencia(
  post: Horario,
  now: Date = new Date(),
): Ocurrencia | null {
  const deHoy = ocurrenciaDeHoy(post, now);
  if (deHoy) return deHoy;

  const hoy = cityDate(now);
  const dias =
    post.schedule === "day" && post.occurs_on
      ? [post.occurs_on]
      : post.schedule === "weekly"
        ? [1, 2, 3, 4, 5, 6, 7].map((n) => addDays(hoy, n))
        : [];

  for (const dia of dias) {
    const ocurrencia = ocurrenciaDelDia(post, dia);
    if (ocurrencia && Date.parse(ocurrencia.fin) > now.getTime()) {
      return ocurrencia;
    }
  }

  return null;
}

export function momentoDe(
  ocurrencia: Ocurrencia,
  now: Date = new Date(),
): Momento {
  const t = now.getTime();
  const inicio = Date.parse(ocurrencia.inicio);
  const fin = Date.parse(ocurrencia.fin);

  if (t >= fin) return { estado: "termino" };

  const quedan = Math.floor((fin - t) / 60_000);
  if (ocurrencia.todoElDia) return { estado: "todo-el-dia", quedan };
  if (t >= inicio) return { estado: "ahora", quedan };

  const faltan = Math.floor((inicio - t) / 60_000);
  return faltan <= AVISO_PRONTO_MIN
    ? { estado: "pronto", faltan }
    : { estado: "mas-tarde", faltan };
}

/**
 * El orden de «Solo hoy»: lo que está a punto de empezar, lo que está
 * pasando, lo que vale todo el día y lo que viene más tarde. Dentro de cada
 * grupo, lo que antes empieza (o antes acaba, si ya empezó), primero.
 */
const RANGO: Record<Momento["estado"], number> = {
  pronto: 0,
  ahora: 1,
  "todo-el-dia": 2,
  "mas-tarde": 3,
  termino: 4,
};

export function compararMomentos(
  a: { ocurrencia: Ocurrencia; momento: Momento },
  b: { ocurrencia: Ocurrencia; momento: Momento },
): number {
  const porEstado = RANGO[a.momento.estado] - RANGO[b.momento.estado];
  if (porEstado !== 0) return porEstado;

  const clave = (x: { ocurrencia: Ocurrencia; momento: Momento }) =>
    Date.parse(
      x.momento.estado === "ahora" ? x.ocurrencia.fin : x.ocurrencia.inicio,
    );
  return clave(a) - clave(b);
}

// ---------------------------------------------------------------------------
// Cómo se dice
// ---------------------------------------------------------------------------

const DIA_SINGULAR = [
  "domingo",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
];
const DIA_PLURAL = [
  "domingos",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábados",
];

/** Lunes primero, que es como se lee una semana aquí. */
const ORDEN_SEMANA = [1, 2, 3, 4, 5, 6, 0];

/**
 * «Cada martes», «Los martes y jueves», «De lunes a viernes», «Los fines de
 * semana», «Todos los días».
 */
export function diasDeLaSemana(weekdays: number[]): string {
  const dias = ORDEN_SEMANA.filter((d) => weekdays.includes(d));
  const clave = dias.join(",");

  if (dias.length === 7) return "Todos los días";
  if (clave === "1,2,3,4,5") return "De lunes a viernes";
  if (clave === "6,0") return "Los fines de semana";
  if (dias.length === 1) return `Cada ${DIA_SINGULAR[dias[0]]}`;

  const nombres = dias.map((d) => DIA_PLURAL[d]);
  return `Los ${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}`;
}

/** Minutos desde la medianoche -> "6:00 p. m.". */
function horaTexto(minutosDelDia: number): string {
  const minutos = ((minutosDelDia % 1440) + 1440) % 1440;
  const hora = Math.floor(minutos / 60);
  const hora12 = hora % 12 === 0 ? 12 : hora % 12;
  const sufijo = hora < 12 ? "a. m." : "p. m.";
  return `${hora12}:${String(minutos % 60).padStart(2, "0")} ${sufijo}`;
}

/** "18:00:00" -> 1080. */
function minutosDeHora(hora: string): number {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

/** Un instante, en minutos desde la medianoche de la ciudad. */
function minutosDeInstante(iso: string): number {
  return minutosDeHora(isoToLocalInput(iso).slice(11, 16));
}

/**
 * "a las 6:00 p. m.", pero "a la 1:00 p. m.": la una es singular, y un «a
 * las 1:00» delata que lo escribió una máquina.
 */
export function aLasHora(iso: string): string {
  const texto = horaTexto(minutosDeInstante(iso));
  return `${texto.startsWith("1:") ? "a la" : "a las"} ${texto}`;
}

/** "hasta las 8:00 p. m." / "hasta la 1:00 a. m.". */
export function hastaLaHora(iso: string): string {
  return `hasta ${aLasHora(iso).slice(2)}`;
}

/** "6:00 p. m.", de un instante, en hora de la ciudad. */
export function horaDe(iso: string): string {
  return horaTexto(minutosDeInstante(iso));
}

/**
 * "de 6:00 a 8:00 p. m.", "de 10:00 a. m. a 2:00 p. m.", "de 9:00 p. m. a
 * 2:00 a. m.". Si las dos horas son de la misma mitad del día, el «p. m.» se
 * dice una vez.
 */
export function franjaHoraria(timeStart: string, duracion: number): string {
  const desde = minutosDeHora(timeStart);
  const inicio = horaTexto(desde);
  const fin = horaTexto(desde + duracion);
  const [inicioHora, inicioSufijo] = partir(inicio);
  const [, finSufijo] = partir(fin);

  return inicioSufijo === finSufijo && duracion < 720
    ? `de ${inicioHora} a ${fin}`
    : `de ${inicio} a ${fin}`;
}

function partir(texto: string): [string, string] {
  const espacio = texto.indexOf(" ");
  return [texto.slice(0, espacio), texto.slice(espacio + 1)];
}

function mayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * Cuándo es, dicho de un vistazo, para donde no hace falta la cuenta atrás:
 * «Sábado, 3 oct · de 6:00 a 8:00 p. m.», «Mañana · todo el día», «Cada
 * martes · de 2:00 a 6:00 p. m.». Null para lo que dura varios días, que se
 * sigue describiendo por su fecha de fin.
 */
export function cuandoEs(post: Horario, now: Date = new Date()): string | null {
  const franja = horaYDuracion(post);
  const hora = franja
    ? franjaHoraria(franja.desde, franja.dura)
    : "todo el día";

  if (post.schedule === "weekly" && post.weekdays) {
    return `${diasDeLaSemana(post.weekdays)} · ${hora}`;
  }

  if (post.schedule === "day" && post.occurs_on) {
    const hoy = cityDate(now);
    const dia =
      post.occurs_on === hoy
        ? "Hoy"
        : post.occurs_on === addDays(hoy, 1)
          ? "Mañana"
          : mayuscula(formatWeekdayDay(post.occurs_on));
    return `${dia} · ${hora}`;
  }

  return null;
}

/** "Empieza en 45 min", "Empieza en 1 hora", "Empieza ya". */
export function empiezaEn(faltan: number): string {
  if (faltan < 1) return "Empieza ya";
  if (faltan >= 60) return "Empieza en 1 hora";
  return `Empieza en ${faltan} min`;
}

/** "en 3 h 20 min", para lo que empieza más tarde. */
export function dentroDe(faltan: number): string {
  return `en ${duracionTexto(faltan)}`;
}
