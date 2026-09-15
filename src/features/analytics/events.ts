import "server-only";

import { after } from "next/server";

import { createClient } from "@/lib/supabase/server";
import type { TablesInsert } from "@/types/database";

import type { AnalyticsEvent } from "./types";
import { normalizeQuery } from "./utils";

type EventRow = TablesInsert<"analytics_events">;

function toRow(event: AnalyticsEvent): EventRow {
  switch (event.type) {
    case "business_view":
      return { type: event.type, business_id: event.businessId };
    case "category_view":
      return { type: event.type, category_id: event.categoryId };
    case "search":
      return { type: event.type, query: normalizeQuery(event.query) };
  }
}

/**
 * Registra un evento en el flujo central.
 *
 * Dos reglas que no se pueden romper:
 *
 * 1. **No retrasa la respuesta.** La escritura va dentro de `after()`, que
 *    Next.js ejecuta cuando la página ya se envió.
 * 2. **No puede tumbar una pantalla.** Cualquier fallo se traga. Perder una
 *    métrica es un problema menor; perder el perfil de un negocio no lo es.
 *
 * El cliente de Supabase se crea ANTES de `after()` y no dentro: desde un
 * Server Component, Next.js prohíbe leer cookies dentro del callback, y
 * `createClient()` las lee. Creado fuera, el callback solo lo usa.
 *
 * `user_id` no se envía: lo pone un trigger con `auth.uid()`. Es la única
 * forma de que un evento no pueda atribuirse a otra persona.
 */
export async function recordEvent(event: AnalyticsEvent): Promise<void> {
  const supabase = await createClient();

  // Resuelve la sesión durante el render, mientras leer cookies está
  // permitido, para que el insert de después no tenga que volver a hacerlo.
  await supabase.auth.getUser();

  const row = toRow(event);

  after(async () => {
    try {
      await supabase.from("analytics_events").insert(row);
    } catch {
      // Silencio deliberado: ver el punto 2 de arriba.
    }
  });
}
