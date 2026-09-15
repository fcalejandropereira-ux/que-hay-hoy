import type { Enums } from "@/types/database";

export type AnalyticsEventType = Enums<"analytics_event_type">;

/**
 * Un evento, descrito por lo que pasó y no por columnas sueltas.
 *
 * La unión discriminada evita el error más típico de un flujo de eventos:
 * registrar un `search` sin texto o un `business_view` sin negocio. La base de
 * datos también lo impide con una restricción, pero aquí falla al compilar.
 */
export type AnalyticsEvent =
  | { type: "business_view"; businessId: string }
  | { type: "category_view"; categoryId: string }
  | { type: "search"; query: string };
