import { siteConfig } from "@/config/site";
import { formatLongDay } from "@/lib/datetime";

import { hastaLaHora, horaDe, type Momento, type Ocurrencia } from "./agenda";

/**
 * La hoja de hoy, en un mensaje: lo que pasa hoy, línea a línea, para
 * pasárselo a alguien.
 *
 * En San Miguel un plan no viaja por un enlace suelto sino por un mensaje de
 * WhatsApp que ya dice a qué hora es y dónde. Esto escribe ese mensaje con la
 * misma agenda de «Solo hoy», en el mismo orden, y `ShareButton` le pone la
 * dirección al final. También le sirve a la casa: es el resumen del día para
 * el canal de WhatsApp, sin escribirlo a mano.
 *
 * Es texto sin formato a propósito: los asteriscos de WhatsApp se ven como
 * asteriscos en cualquier otra aplicación.
 */
const MAXIMO = 8;

export function hojaParaCompartir(
  agenda: {
    title: string;
    business: { name: string } | null;
    ocurrencia: Ocurrencia;
    momento: Momento;
  }[],
  ahora: Date,
): string {
  const dia = formatLongDay(ahora.toISOString());
  const lineas = agenda.slice(0, MAXIMO).map((post) => {
    const quien = post.business ? ` — ${post.business.name}` : "";
    return `• ${cuando(post.ocurrencia, post.momento)} · ${post.title}${quien}`;
  });
  const resto = agenda.length - lineas.length;

  return [
    `¿Qué hay hoy en ${siteConfig.city.name}?`,
    dia.charAt(0).toUpperCase() + dia.slice(1),
    "",
    ...lineas,
    ...(resto > 0
      ? [resto === 1 ? "…y una cosa más." : `…y ${resto} cosas más.`]
      : []),
    "",
    "Todo, con su hora:",
  ].join("\n");
}

/** «Todo el día», «Ahora, hasta las 9:00 p. m.» o la hora a la que empieza. */
function cuando(ocurrencia: Ocurrencia, momento: Momento): string {
  if (ocurrencia.todoElDia) return "Todo el día";
  if (momento.estado === "ahora") {
    return `Ahora, ${hastaLaHora(ocurrencia.fin)}`;
  }
  return horaDe(ocurrencia.inicio);
}
