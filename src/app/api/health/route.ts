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
  const escritura = checkWriteToken();
  const ok = supabase.ok && escritura.ok;

  return NextResponse.json(
    {
      status: ok ? "ok" : "degraded",
      app: "que-hay-hoy",
      timestamp: new Date().toISOString(),
      checks: { supabase, escritura },
    },
    { status: ok ? 200 : 503 },
  );
}

/**
 * ¿Está configurado el secreto de escritura?
 *
 * Existe porque el secreto se lee al atender una petición y no al construir
 * —que es lo correcto para un secreto— y eso tiene una consecuencia: un valor
 * mal puesto ya no rompe el despliegue, rompe las páginas. Esta comprobación
 * lo devuelve a un sitio donde se ve de un vistazo.
 *
 * Dice **si hay valor, nunca cuál**, y no compara nada que venga de fuera: no
 * es un oráculo con el que adivinar el secreto a base de intentos. Que
 * coincida con el de la base de datos es otra cosa, y eso lo dice la
 * analítica en los registros del servidor.
 */
function checkWriteToken() {
  // Se lee `process.env` directamente y no `serverEnv`, que lanzaría: el
  // trabajo de esta función es informar del fallo, no propagarlo.
  const valor = process.env.QHH_WRITE_TOKEN;

  return {
    ok: Boolean(valor && valor.trim() !== ""),
    variable: "QHH_WRITE_TOKEN",
  };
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
