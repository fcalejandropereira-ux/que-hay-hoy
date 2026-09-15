import type { Enums } from "@/types/database";

export type AnalyticsEventType = Enums<"analytics_event_type">;
export type ContactMethod = Enums<"contact_method">;

/**
 * Un evento, descrito por lo que pasó y no por columnas sueltas.
 *
 * La unión discriminada evita el error más típico de un flujo de eventos:
 * registrar un `search` sin texto o un `contact_click` sin decir en qué se
 * pulsó. La base de datos también lo impide con restricciones, pero aquí falla
 * al compilar.
 */
export type AnalyticsEvent =
  | { type: "business_view"; businessId: string }
  | { type: "category_view"; categoryId: string }
  | { type: "today_view" }
  | { type: "search"; query: string }
  | { type: "contact_click"; businessId: string; method: ContactMethod };

/** Lo que devuelve el panel de audiencia. Siempre agregado, nunca una fila. */
export type AudienceTotals = {
  personas: number;
  contactos: number;
  personasPrevias: number;
  contactosPrevios: number;
};

export type AudienceDay = {
  dia: string;
  personas: number;
  contactos: number;
};

export type ContactBreakdown = {
  metodo: ContactMethod;
  personas: number;
};
