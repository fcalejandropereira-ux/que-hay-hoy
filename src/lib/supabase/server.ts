import "server-only";

import { cookies } from "next/headers";

import { createServerClient } from "@supabase/ssr";

import { env } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Cliente de Supabase para Server Components, Server Actions y Route Handlers.
 *
 * Actúa siempre en nombre del usuario autenticado (o del rol anónimo), por lo
 * que las políticas RLS se aplican con normalidad. Nunca cachear ni reutilizar
 * la instancia entre peticiones: cada request tiene sus propias cookies.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(env.supabaseUrl, env.supabaseKey, {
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
