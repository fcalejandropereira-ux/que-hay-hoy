import type { DiscountType } from "@/features/promotions/types";

import type { PostSchedule, PostType } from "./types";

/**
 * Lo que una plantilla deja escrito en el formulario de publicar.
 *
 * Solo valores de partida: el negocio los cambia antes de publicar, y nada
 * de esto se guarda en ningún sitio. Las horas son de la ciudad (ADR 0014) y
 * los días de la semana siguen la convención de Postgres (0 = domingo).
 */
export type Plantilla = {
  id: string;
  nombre: string;
  /** Cuándo sale, dicho en corto, para el botón que la elige. */
  cuando: string;
  type: PostType;
  title: string;
  body: string;
  schedule: PostSchedule;
  weekdays?: number[];
  /** «HH:MM». Sin hora, es todo el día. */
  timeStart?: string;
  durationMinutes?: number;
  discountType?: DiscountType;
  discountValue?: number;
  conditions?: string;
};

/**
 * Las publicaciones que más se repiten en un negocio de la ciudad, listas
 * para rellenar. Existen para que publicar cueste un minuto desde el
 * teléfono: el menú del día es lo que convierte la web en algo que se mira
 * cada día, y el formulario completo, con sus tres formas de «¿Cuándo es?»,
 * pide decidir demasiado para algo que se publica a diario.
 *
 * El texto deja huecos con dos puntos («Sopa: ») en vez de puntos
 * suspensivos: un hueco sin rellenar se nota menos publicado que un «…».
 */
export const PLANTILLAS: readonly Plantilla[] = [
  {
    id: "menu-del-dia",
    nombre: "Menú del día",
    cuando: "Hoy, de 11:00 a 3:00",
    type: "announcement",
    title: "Menú del día",
    body: "Sopa: \nPlato fuerte: \nBebida: \nPrecio: $",
    schedule: "day",
    timeStart: "11:00",
    durationMinutes: 240,
  },
  {
    id: "dos-por-uno",
    nombre: "2x1",
    cuando: "Hoy, todo el día",
    type: "promotion",
    title: "2x1",
    body: "Llévate dos y paga uno en: ",
    schedule: "day",
    discountType: "freebie",
    conditions: "Hasta agotar existencias.",
  },
  {
    id: "happy-hour",
    nombre: "Happy hour",
    cuando: "De lunes a viernes, de 5:00 a 7:00",
    type: "promotion",
    title: "Happy hour",
    body: "2x1 en: ",
    schedule: "weekly",
    weekdays: [1, 2, 3, 4, 5],
    timeStart: "17:00",
    durationMinutes: 120,
    discountType: "freebie",
    conditions: "Solo en el local.",
  },
  {
    id: "descuento-de-hoy",
    nombre: "Descuento de hoy",
    cuando: "Hoy, todo el día",
    type: "promotion",
    title: "20% de descuento hoy",
    body: "En: ",
    schedule: "day",
    discountType: "percentage",
    discountValue: 20,
  },
  {
    id: "musica-en-vivo",
    nombre: "Música en vivo",
    cuando: "Hoy, a las 7:00 de la noche",
    type: "event",
    title: "Música en vivo",
    body: "Toca: \nEntrada: ",
    schedule: "day",
    timeStart: "19:00",
    durationMinutes: 180,
  },
  {
    id: "recien-llegado",
    nombre: "Recién llegado",
    cuando: "Varios días seguidos",
    type: "announcement",
    title: "Recién llegado",
    body: "Ya tenemos: ",
    schedule: "range",
  },
];

export function plantillaPorId(id: string | undefined): Plantilla | undefined {
  return PLANTILLAS.find((plantilla) => plantilla.id === id);
}
