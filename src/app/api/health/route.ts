import { NextResponse } from "next/server";

import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

/**
 * Endpoint de diagnóstico: confirma que la app arranca, que las variables de
 * entorno están completas y que el proyecto de Supabase responde.
 *
 * Útil en local (`/api/health`) y más adelante como health check en Vercel.
 * No expone secretos ni datos de usuarios.
 */
export async function GET() {
  const supabase = await checkSupabase();

  return NextResponse.json(
    {
      status: supabase.ok ? "ok" : "degraded",
      app: "que-hay-hoy",
      timestamp: new Date().toISOString(),
      checks: { supabase },
    },
    { status: supabase.ok ? 200 : 503 },
  );
}

async function checkSupabase() {
  try {
    // `/auth/v1/health` valida la URL del proyecto y la clave publicable:
    // responde 401 si la clave no es válida. No necesita sesión ni tablas.
    // Cuando existan tablas (Fase 1) añadiremos una consulta ligera para
    // cubrir también PostgREST y la base de datos.
    const response = await fetch(`${env.supabaseUrl}/auth/v1/health`, {
      headers: { apikey: env.supabaseKey },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    return { ok: response.ok, httpStatus: response.status };
  } catch (error) {
    return {
      ok: false,
      httpStatus: null,
      error: error instanceof Error ? error.message : "Error desconocido",
    };
  }
}
