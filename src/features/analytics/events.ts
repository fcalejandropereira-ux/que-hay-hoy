import "server-only";

import { cookies } from "next/headers";
import { after } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { parseVisitorId, VISITOR_COOKIE } from "@/lib/visitor";
import type { TablesInsert } from "@/types/database";

import type { AnalyticsEvent } from "./types";
import { normalizeQuery } from "./utils";

type EventRow = TablesInsert<"analytics_events">;

function toRow(event: AnalyticsEvent, sessionId: string): EventRow {
  const base = { session_id: sessionId };

  switch (event.type) {
    case "business_view":
      return { ...base, type: event.type, business_id: event.businessId };
    case "category_view":
      return { ...base, type: event.type, category_id: event.categoryId };
    case "today_view":
      return { ...base, type: event.type };
    case "search":
      return { ...base, type: event.type, query: normalizeQuery(event.query) };
    case "contact_click":
      return {
        ...base,
        type: event.type,
        business_id: event.businessId,
        contact_method: event.method,
      };
  }
}

/**
 * Registra un evento en el flujo central.
 *
 * Tres reglas que no se pueden romper:
 *
 * 1. **No retrasa la respuesta.** La escritura va dentro de `after()`, que
 *    Next.js ejecuta cuando la página ya se envió.
 * 2. **No puede tumbar una pantalla.** Cualquier fallo se traga. Perder una
 *    métrica es un problema menor; perder el perfil de un negocio no lo es.
 * 3. **Sin identificador de visitante no hay evento.** Una fila sin
 *    `session_id` no contaría para nada — las métricas cuentan personas
 *    distintas — y solo engordaría la tabla.
 *
 * El cliente de Supabase y la cookie se leen ANTES de `after()` y no dentro:
 * desde un Server Component, Next.js prohíbe leer cookies dentro del callback.
 *
 * El índice único de la base de datos rechaza el mismo evento de la misma
 * persona en la misma hora. Ese rechazo llega aquí como un error cualquiera y
 * se traga igual: la fila que hace falta ya existe, así que no hay nada que
 * hacer.
 */
export async function recordEvent(event: AnalyticsEvent): Promise<void> {
  const sessionId = parseVisitorId(
    (await cookies()).get(VISITOR_COOKIE)?.value,
  );

  if (!sessionId) return;

  const supabase = await createClient();

  // Resuelve la sesión durante el render, mientras leer cookies está
  // permitido, para que el insert de después no tenga que volver a hacerlo.
  await supabase.auth.getUser();

  const row = toRow(event, sessionId);

  after(async () => {
    try {
      const { error } = await supabase.from("analytics_events").insert(row);

      // `insert` no lanza: devuelve el error. Un `catch` vacío alrededor no
      // tragaba nada, solo daba la impresión de hacerlo.
      //
      // El duplicado es el caso normal y no se dice nada: la fila que hacía
      // falta ya existe. Cualquier otro error sí se escribe en el registro del
      // servidor, y en particular el 42501: significa que `QHH_WRITE_TOKEN` no
      // coincide con el secreto de la base de datos, y sin este aviso la
      // analítica se quedaría muda sin que nadie se enterara.
      if (error && error.code !== "23505") {
        console.warn(
          `[analytics] evento descartado (${error.code}): ${error.message}`,
        );
      }
    } catch (error) {
      // Fallo de red o de DNS. Perder una métrica es un problema menor.
      console.warn("[analytics] no se pudo registrar el evento", error);
    }
  });
}
