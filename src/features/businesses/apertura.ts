import { siteConfig } from "@/config/site";

import type { BusinessHour } from "./types";
import { WEEKDAYS, formatTime } from "./utils";

/**
 * ¿Está abierto ahora?
 *
 * Era lo que se aplazó a propósito en la Fase 2 («los horarios se muestran,
 * pero no se calcula si el negocio está abierto en este momento») y es la
 * pregunta que se hace cualquiera antes de salir de casa. Se resuelve aquí,
 * sin base de datos: los tramos ya se leen para pintar el horario, y la hora
 * de la ciudad es fija (El Salvador no cambia de hora). Ver ADR 0014.
 *
 * Se trabaja en **minutos de la semana** en hora de la ciudad, de 0 (domingo
 * a las 00:00) a 10 079. Así un tramo que cruza la medianoche —un bar de
 * 18:00 a 02:00— es un intervalo normal que termina al día siguiente, y el
 * del sábado que acaba el domingo se comprueba sumando una semana.
 */

export type Tramo = Pick<BusinessHour, "weekday" | "opens_at" | "closes_at">;

export type EstadoApertura =
  | { tipo: "abierto"; cierra: string; pronto: boolean }
  | { tipo: "cerrado"; abre: string | null }
  | { tipo: "sin-horario" };

const MIN_DIA = 24 * 60;
const MIN_SEMANA = 7 * MIN_DIA;

/** Antes de esto, «cierra pronto». Una hora da tiempo a llegar. */
const AVISO_CIERRE_MIN = 60;

function aMinutos(hora: string): number {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

/** Minuto de la semana en hora de la ciudad. */
export function minutoDeLaSemana(now: Date = new Date()): number {
  const local = new Date(
    now.getTime() + siteConfig.city.utcOffsetMinutes * 60_000,
  );
  return (
    local.getUTCDay() * MIN_DIA +
    local.getUTCHours() * 60 +
    local.getUTCMinutes()
  );
}

/** Día de la semana de hoy en la ciudad, con la convención de PostgreSQL. */
export function diaDeHoy(now: Date = new Date()): number {
  return Math.floor(minutoDeLaSemana(now) / MIN_DIA);
}

/**
 * "a las 9:00 p. m.", pero "a la 1:00 p. m.": en español la una es singular,
 * y un «a las 1:00» delata que lo escribió una máquina.
 */
export function aLasHora(hora: string): string {
  const texto = formatTime(hora);
  return `${texto.startsWith("1:") ? "a la" : "a las"} ${texto}`;
}

function nombreDia(weekday: number): string {
  const dia = WEEKDAYS.find((d) => d.value === weekday);
  return dia ? dia.label.toLowerCase() : "";
}

export function estadoApertura(
  tramos: Tramo[] | null | undefined,
  now: Date = new Date(),
): EstadoApertura {
  if (!tramos || tramos.length === 0) return { tipo: "sin-horario" };

  const t = minutoDeLaSemana(now);

  const intervalos = tramos.map((tramo) => {
    const abre = aMinutos(tramo.opens_at);
    const cierra = aMinutos(tramo.closes_at);
    const inicio = tramo.weekday * MIN_DIA + abre;
    // Si la hora de cierre no es posterior a la de apertura, cierra al día
    // siguiente: 18:00–02:00, o un negocio que cierra a las 00:00.
    const fin =
      tramo.weekday * MIN_DIA + (cierra > abre ? cierra : cierra + MIN_DIA);
    return { inicio, fin, tramo };
  });

  for (const intervalo of intervalos) {
    for (const x of [t, t + MIN_SEMANA]) {
      if (x >= intervalo.inicio && x < intervalo.fin) {
        return {
          tipo: "abierto",
          cierra: aLasHora(intervalo.tramo.closes_at),
          pronto: intervalo.fin - x <= AVISO_CIERRE_MIN,
        };
      }
    }
  }

  // Cerrado: la próxima apertura, dando la vuelta a la semana si hace falta.
  let proxima: { espera: number; tramo: Tramo } | null = null;
  for (const intervalo of intervalos) {
    let espera = intervalo.inicio - t;
    if (espera <= 0) espera += MIN_SEMANA;
    if (!proxima || espera < proxima.espera) {
      proxima = { espera, tramo: intervalo.tramo };
    }
  }

  if (!proxima) return { tipo: "cerrado", abre: null };

  const hora = aLasHora(proxima.tramo.opens_at);
  const hoy = Math.floor(t / MIN_DIA);
  const diasHasta = (proxima.tramo.weekday - hoy + 7) % 7;

  let abre: string;
  if (diasHasta === 0 && proxima.espera < MIN_DIA) {
    abre = `hoy ${hora}`;
  } else if (diasHasta === 1) {
    abre = `mañana ${hora}`;
  } else {
    abre = `el ${nombreDia(proxima.tramo.weekday)} ${hora}`;
  }

  return { tipo: "cerrado", abre };
}

/** ¿Está abierto ahora? Para filtrar listados. */
export function estaAbierto(
  tramos: Tramo[] | null | undefined,
  now: Date = new Date(),
): boolean {
  return estadoApertura(tramos, now).tipo === "abierto";
}
