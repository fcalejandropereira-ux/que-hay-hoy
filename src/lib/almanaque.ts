/**
 * Lo que trae un almanaque de taco al dorso de cada hoja: el refrán del día,
 * la luna y las fechas señaladas que vienen. Es lo que pinta «Al dorso de la
 * hoja», en la portada (`components/brand/dorso-de-la-hoja.tsx`, ADR 0040).
 *
 * Todo es puro y sale de la fecha: no hay servicio externo que consultar ni
 * dato que mantener, y la hoja de un día dice lo mismo a todo el mundo. Los
 * días son días del calendario de la ciudad ("2026-11-13"), como en
 * `lib/datetime.ts`. Este archivo no importa nada a propósito: se puede
 * comprobar a mano con `node`.
 */

const DIA_MS = 24 * 60 * 60 * 1000;

function aUtc(dia: string): number {
  const [year, month, day] = dia.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function aDia(utc: number): string {
  return new Date(utc).toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// El refrán del día
// ---------------------------------------------------------------------------

/**
 * Refranes de los de toda la vida, de los que se dicen en un mostrador:
 * del tiempo, de la mesa y del negocio. Uno por día, en este orden y vuelta
 * a empezar; con más de cuarenta, ninguno se repite en un mes.
 */
export const REFRANES = [
  "No dejes para mañana lo que puedes hacer hoy.",
  "Camarón que se duerme, se lo lleva la corriente.",
  "Barriga llena, corazón contento.",
  "El que tiene tienda, que la atienda.",
  "Más vale pájaro en mano que cien volando.",
  "A buen hambre no hay pan duro.",
  "Nunca es tarde si la dicha es buena.",
  "El que busca, encuentra.",
  "A falta de pan, buenas son tortillas.",
  "Cuentas claras, amistades largas.",
  "El que madruga coge agua clara.",
  "A mal tiempo, buena cara.",
  "Poco a poco se anda lejos.",
  "Donde comen dos, comen tres.",
  "El que no arriesga, no gana.",
  "En la variedad está el gusto.",
  "Hoy por ti, mañana por mí.",
  "De grano en grano, llena la gallina el buche.",
  "Lo bueno, si breve, dos veces bueno.",
  "Más vale tarde que nunca.",
  "Quien siembra, cosecha.",
  "A la tercera va la vencida.",
  "El tiempo es oro.",
  "Al pan, pan, y al vino, vino.",
  "Quien canta, sus males espanta.",
  "A caballo regalado no se le mira el diente.",
  "La práctica hace al maestro.",
  "El que la sigue, la consigue.",
  "Hablando se entiende la gente.",
  "Cada día trae su afán.",
  "Querer es poder.",
  "Zapatero, a tus zapatos.",
  "Después de la tormenta viene la calma.",
  "Más vale maña que fuerza.",
  "Al buen entendedor, pocas palabras.",
  "No hay mal que por bien no venga.",
  "El que guarda, siempre tiene.",
  "Quien a buen árbol se arrima, buena sombra le cobija.",
  "Roma no se hizo en un día.",
  "Obras son amores, y no buenas razones.",
  "A donde fueres, haz lo que vieres.",
  "Mañana será otro día.",
] as const;

export function refranDelDia(dia: string): string {
  const numero = Math.round(aUtc(dia) / DIA_MS);
  return REFRANES[
    ((numero % REFRANES.length) + REFRANES.length) % REFRANES.length
  ];
}

// ---------------------------------------------------------------------------
// La luna
// ---------------------------------------------------------------------------

export type Luna = {
  /** Punto del ciclo: 0 es luna nueva; 0,25, cuarto creciente; 0,5, llena. */
  ciclo: number;
  /** Parte del disco que se ve iluminada, de 0 a 1. */
  iluminada: number;
  nombre: string;
};

const RAD = Math.PI / 180;

function seno(grados: number): number {
  return Math.sin(grados * RAD);
}

/**
 * La fase de la luna a mediodía de ese día en la ciudad (`desfaseMin`, los
 * minutos respecto a UTC: -360 en El Salvador).
 *
 * No es la media de 29,53 días, que se desvía hasta medio día: se calcula
 * dónde están de verdad el Sol y la Luna con las series cortas del
 * *Astronomical Almanac* (seis términos para la Luna, dos para el Sol). El
 * ángulo entre los dos —la elongación— es la fase, con un error de menos de
 * un grado: un par de horas, de sobra para decir el día.
 *
 * Los nombres dejan un margen de un día a cada lado de la luna nueva, la
 * llena y los cuartos: es lo que se ve a simple vista.
 */
export function faseDeLaLuna(dia: string, desfaseMin = -360): Luna {
  const mediodia = aUtc(dia) + 12 * 60 * 60 * 1000 - desfaseMin * 60 * 1000;
  // Siglos julianos desde J2000 (1 de enero de 2000 a las 12:00 TT).
  const t = (mediodia / DIA_MS + 2440587.5 - 2451545) / 36525;

  const luna =
    218.32 +
    481267.881 * t +
    6.29 * seno(135.0 + 477198.87 * t) -
    1.27 * seno(259.3 - 413335.36 * t) +
    0.66 * seno(235.7 + 890534.22 * t) +
    0.21 * seno(269.9 + 954397.74 * t) -
    0.19 * seno(357.5 + 35999.05 * t) -
    0.11 * seno(186.5 + 966404.03 * t);

  const anomalia = 357.528 + 35999.05 * t;
  const sol =
    280.46 + 36000.771 * t + 1.915 * seno(anomalia) + 0.02 * seno(2 * anomalia);

  const elongacion = (((luna - sol) % 360) + 360) % 360;
  const ciclo = elongacion / 360;

  return {
    ciclo,
    iluminada: (1 - Math.cos(elongacion * RAD)) / 2,
    nombre: nombreDeLaFase(elongacion),
  };
}

/** Un día de luna son unos 12° de elongación: ese es el margen. */
function nombreDeLaFase(elongacion: number): string {
  if (elongacion < 12 || elongacion >= 348) return "Luna nueva";
  if (elongacion < 78) return "Luna creciente";
  if (elongacion < 102) return "Cuarto creciente";
  if (elongacion < 168) return "Gibosa creciente";
  if (elongacion < 192) return "Luna llena";
  if (elongacion < 258) return "Gibosa menguante";
  if (elongacion < 282) return "Cuarto menguante";
  return "Luna menguante";
}

// ---------------------------------------------------------------------------
// Las fechas señaladas
// ---------------------------------------------------------------------------

export type FechaSenalada = {
  /** El día del calendario: "2026-11-28". */
  dia: string;
  nombre: string;
  /** Días que faltan desde el día por el que se preguntó. 0 es hoy. */
  faltan: number;
};

/**
 * Las de fecha fija, como [mes, día, nombre]. Son las que mueven la calle en
 * San Miguel: las de la mesa, las del regalo y las de la ciudad. El Día de
 * la Madre es el 10 de mayo y el del Padre el 17 de junio, como en todo El
 * Salvador; el 21 de noviembre es la Virgen de la Paz, la patrona.
 *
 * Una por celebración: Navidad y no también Nochebuena, Fin de Año y no
 * también Año Nuevo. Dos días seguidos en la lista dirían lo mismo dos veces.
 */
const FIJAS: [number, number, string][] = [
  [2, 14, "Día de la Amistad"],
  [5, 10, "Día de la Madre"],
  [6, 17, "Día del Padre"],
  [6, 22, "Día del Maestro"],
  [9, 15, "Día de la Independencia"],
  [10, 1, "Día de la Niñez"],
  [11, 2, "Día de los Difuntos"],
  [11, 21, "Virgen de la Paz"],
  [12, 25, "Navidad"],
  [12, 31, "Fin de Año"],
];

function fecha(year: number, month: number, day: number): string {
  return aDia(Date.UTC(year, month - 1, day));
}

/** El Domingo de Resurrección, por el algoritmo gregoriano de siempre. */
export function domingoDeResurreccion(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return fecha(year, mes, dia);
}

/** El Carnaval de San Miguel: el último sábado de noviembre. */
export function carnavalDeSanMiguel(year: number): string {
  // El 30 de noviembre, y hacia atrás hasta el sábado (6).
  const fin = Date.UTC(year, 10, 30);
  const atras = (new Date(fin).getUTCDay() + 1) % 7;
  return aDia(fin - atras * DIA_MS);
}

function delAnio(year: number): Omit<FechaSenalada, "faltan">[] {
  const pascua = aUtc(domingoDeResurreccion(year));
  return [
    ...FIJAS.map(([mes, dia, nombre]) => ({
      dia: fecha(year, mes, dia),
      nombre,
    })),
    // La Semana Santa empieza el Domingo de Ramos, una semana antes.
    { dia: aDia(pascua - 7 * DIA_MS), nombre: "Semana Santa" },
    { dia: carnavalDeSanMiguel(year), nombre: "Carnaval de San Miguel" },
  ];
}

/**
 * Las fechas señaladas que vienen, empezando por hoy mismo si hoy es una, de
 * la más próxima a la más lejana.
 */
export function proximasFechas(dia: string, cuantas = 2): FechaSenalada[] {
  const year = Number(dia.slice(0, 4));
  const hoy = aUtc(dia);

  return [...delAnio(year), ...delAnio(year + 1)]
    .map((senalada) => ({
      ...senalada,
      faltan: Math.round((aUtc(senalada.dia) - hoy) / DIA_MS),
    }))
    .filter((senalada) => senalada.faltan >= 0)
    .sort((a, b) => a.faltan - b.faltan)
    .slice(0, cuantas);
}
