import "server-only";

import { cookies } from "next/headers";

import { createServerClient } from "@supabase/ssr";

import { env } from "@/lib/env";
import { serverEnv } from "@/lib/env-server";
import type { Database } from "@/types/database";

import { fetchConReintento } from "./fetch-con-reintento";

/**
 * Cliente de Supabase para Server Components, Server Actions y Route Handlers.
 *
 * Actúa siempre en nombre del usuario autenticado (o del rol anónimo), por lo
 * que las políticas RLS se aplican con normalidad. Nunca cachear ni reutilizar
 * la instancia entre peticiones: cada request tiene sus propias cookies.
 *
 * Desde la Fase 8 añade la cabecera `x-qhh-write`, que es lo único que
 * distingue una escritura nuestra de la de cualquiera que copie la clave
 * publicable del HTML. Va aquí, en la fábrica, y no en cada llamada, porque
 * "acordarse de ponerla" no es una garantía. El cliente de navegador
 * (`./client.ts`) no la lleva y no debe llevarla nunca.
 *
 * Ver `docs/decisions/0021-escritura-de-confianza.md`.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(env.supabaseUrl, env.supabaseKey, {
    global: {
      headers: { "x-qhh-write": serverEnv.writeToken },
      fetch: fetchConReintento,
    },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Los Server Components no pueden escribir cookies. Es esperado:
          // el proxy (src/proxy.ts) ya refrescó la sesión para esta petición.
        }
      },
    },
  });
}
