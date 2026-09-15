import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

import { env } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Cliente anónimo, sin cookies y sin sesión.
 *
 * Para lo que tiene que ser igual para todo el mundo: el sitemap, y cualquier
 * cosa parecida que se cachee y se sirva a cualquiera. Usar el cliente normal
 * ahí sería un error silencioso — leería la sesión de quien provocó la
 * regeneración y podría acabar publicando en el sitemap un negocio que solo
 * ve su equipo.
 *
 * Actúa como `anon`, así que RLS solo le deja ver lo público y aprobado. No
 * lleva la cabecera de escritura: desde aquí no se escribe nada.
 */
export function createPublicClient() {
  return createSupabaseClient<Database>(env.supabaseUrl, env.supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
