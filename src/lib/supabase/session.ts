import { NextResponse, type NextRequest } from "next/server";

import { createServerClient } from "@supabase/ssr";

import { env } from "@/lib/env";
import type { Database } from "@/types/database";

import { fetchConReintento } from "./fetch-con-reintento";

/**
 * Refresca el token de sesión de Supabase en cada petición y lo reescribe en
 * las cookies de la respuesta. Sin esto, los Server Components verían tokens
 * expirados y el usuario perdería la sesión de forma aleatoria.
 *
 * Aquí NO se decide autorización: solo se mantiene viva la sesión. Las
 * redirecciones por rol (consumidor / negocio / admin) llegarán en la Fase 1,
 * y la autorización real siempre vive en las políticas RLS.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    env.supabaseUrl,
    env.supabaseKey,
    {
      global: { fetch: fetchConReintento },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  // Importante: no eliminar. `getUser()` es lo que dispara el refresco del
  // token y valida la sesión contra el servidor de Auth.
  await supabase.auth.getUser();

  return response;
}
