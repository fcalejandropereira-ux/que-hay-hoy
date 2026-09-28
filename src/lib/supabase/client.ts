import { createBrowserClient } from "@supabase/ssr";

import { env } from "@/lib/env";
import type { Database } from "@/types/database";

import { fetchConReintento } from "./fetch-con-reintento";

/**
 * Cliente de Supabase para Client Components ("use client").
 *
 * Usa la sesión guardada en cookies, por lo que comparte estado con el cliente
 * de servidor. Para leer datos en el render inicial prefiere el cliente de
 * servidor (`@/lib/supabase/server`): es más rápido y evita cascadas de red.
 */
export function createClient() {
  return createBrowserClient<Database>(env.supabaseUrl, env.supabaseKey, {
    global: { fetch: fetchConReintento },
  });
}
